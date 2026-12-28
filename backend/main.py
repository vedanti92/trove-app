import os
import tempfile
from pathlib import Path

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from starlette.concurrency import run_in_threadpool

from langchain_core.messages import HumanMessage, AIMessage
from typing import Literal

from agent import agent_graph
from rag import ingest_document, list_documents, delete_document

# Load environment variables
load_dotenv()

# Create FastAPI application
app = FastAPI(title="Trove - AI Research Assistant API")

# Allow the Next.js frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Maximum PDF upload size: 10 MB
MAX_FILE_SIZE = 10 * 1024 * 1024

# Define request and response models
class ConversationMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1)

class ChatRequest(BaseModel):
    message: str = Field(min_length=1)
    history: list[ConversationMessage] = Field(default_factory=list)

class SourceReference(BaseModel):
    source: str
    pages: list[int]
    document_id: str | None = None

class ChatResponse(BaseModel):
    response: str
    agent_steps: list
    sources: list[SourceReference] = Field(default_factory=list)

class IngestResponse(BaseModel):
    message: str
    document_id: str
    chunks_created: int

class DocumentResponse(BaseModel):
    document_id: str
    source: str
    chunks_count: int

# Convert Gemini response content into readable text
def extract_response_text(content):

    if isinstance(content, str):
        return content

    if isinstance(content, list):
        return "".join(
            block.get("text", "")
            for block in content
            if isinstance(block, dict)
            and block.get("type") == "text"
        )

    return str(content)

# Extract source references from the agent's messages
def extract_sources(messages):
    sources = {}

    for message in messages:
        artifact = getattr(message, "artifact", None)

        if not isinstance(artifact, list):
            continue

        for source in artifact:
            filename = source.get("source", "Unknown")
            document_id = source.get("document_id")
            page_number = source.get("page_number")

            key = document_id or filename

            if key not in sources:
                sources[key] = {
                    "source": filename,
                    "pages": [],
                    "document_id": document_id
                }

            if page_number is not None:
                if page_number not in sources[key]["pages"]:
                    sources[key]["pages"].append(page_number)
                    
    for source in sources.values():
        source["pages"].sort()
        
    return list(sources.values())

# Chat endpoint
@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):

    if not request.message.strip():
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    try:
        # Convert previous conversation messages into LangChain messages
        history_messages = []

        for msg in request.history:
            if msg.role == "user":
                history_messages.append(
                    HumanMessage(content=msg.content)
                )
            else:
                history_messages.append(
                    AIMessage(content=msg.content)
                )

        # Prepare the initial LangGraph state
        initial_state = {
            "messages": history_messages + [
                HumanMessage(content=request.message.strip())
            ],
            "agent_steps": [
                {
                    "type": "start",
                    "query": request.message.strip()
                }
            ]
        }

        # Execute the agent without blocking the event loop
        result = await run_in_threadpool(
            agent_graph.invoke,
            initial_state
        )

        # Extract the final answer
        final_message = result["messages"][-1].content
        response_text = extract_response_text(final_message)

        # Extract workflow activity
        steps = result.get("agent_steps", [])
        sources = extract_sources(result["messages"])

        return ChatResponse(
            response=response_text,
            agent_steps=steps,
            sources=sources
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An error occurred while processing your question."
        )

# PDF document ingestion endpoint
@app.post("/ingest", response_model=IngestResponse)
async def ingest(file: UploadFile = File(...)):

    if not file.filename or Path(file.filename).suffix.lower() != ".pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )

    try:
        # Read the uploaded file
        file_content = await file.read()

        if not file_content:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty."
            )

        if len(file_content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413,
                detail="PDF file size cannot exceed 10 MB."
            )

        # Save temporarily so PdfReader can process it
        with tempfile.NamedTemporaryFile(
            suffix=".pdf",
            delete=False
        ) as temp_file:

            temp_file.write(file_content)
            temp_path = temp_file.name

        try:
            # Extract, chunk and store the PDF
            result = await run_in_threadpool(
                ingest_document,
                temp_path,
                file.filename
            )

        finally:
            # Remove the temporary file
            if os.path.exists(temp_path):
                os.remove(temp_path)

        return IngestResponse(
            message=f"Successfully ingested '{file.filename}'",
            document_id=result["document_id"],
            chunks_created=result["chunks_created"]
        )

    except HTTPException:
        raise

    except (ValueError, FileNotFoundError) as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An error occurred while processing the PDF."
        )

    finally:
        await file.close()

# Get all uploaded documents
@app.get("/documents", response_model=list[DocumentResponse])
async def get_documents():

    try:
        documents = await run_in_threadpool(list_documents)

        return documents

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An error occurred while retrieving documents."
        )

# Delete an uploaded document
@app.delete("/documents/{document_id}")
async def remove_document(document_id: str):

    try:
        deleted_chunks = await run_in_threadpool(
            delete_document,
            document_id
        )

        if deleted_chunks == 0:
            raise HTTPException(
                status_code=404,
                detail="Document not found."
            )

        return {
            "message": "Document deleted successfully.",
            "chunks_deleted": deleted_chunks
        }

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An error occurred while deleting the document."
        )

# Health check endpoint
@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "agent": "ready"
    }
