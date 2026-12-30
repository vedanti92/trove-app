import os
import tempfile
from pathlib import Path
from uuid import UUID

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from starlette.concurrency import run_in_threadpool

from langchain_core.messages import HumanMessage, AIMessage
from typing import Literal

from agent import agent_graph
from rag import ingest_document, list_documents, delete_document

from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas import UserCreate, UserResponse
from auth import hash_password
from schemas import UserLogin, TokenResponse
from auth import verify_password, create_access_token
from auth import get_current_user
from models import Conversation
from schemas import ConversationCreate, ConversationUpdate, ConversationResponse
from models import Message
from schemas import MessageResponse
from datetime import datetime, timezone
from schemas import MessageCreate, MessageResponse
from models import Message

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
class ChatRequest(BaseModel):
    conversation_id: UUID
    message: str = Field(min_length=1)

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

# Authentication Endpoint
@app.get("/auth/me", response_model=UserResponse)
def get_user_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user

# Registration endpoint
@app.post(
    "/auth/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    user_data: UserCreate,
    db: Session = Depends(get_db)
):
    # Check if user already exists
    existing_user = db.query(User).filter(
        User.email == user_data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )

    # Hash the password
    hashed_password = hash_password(user_data.password)

    # Create new user
    new_user = User(
        email=user_data.email,
        hashed_password=hashed_password
    )

    # Save user to database
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user

@app.post(
    "/auth/login",
    response_model=TokenResponse
)
def login_user(
    user_data: UserLogin,
    db: Session = Depends(get_db)
):
    # Find user by email
    user = db.query(User).filter(
        User.email == user_data.email
    ).first()

    # Verify user credentials
    if not user or not verify_password(
        user_data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    # Generate JWT access token
    access_token = create_access_token(user.id)

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }
    
# Conversations endpoint
@app.post(
    "/conversations",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED
)
def create_conversation(
    conversation_data: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_conversation = Conversation(
        title=conversation_data.title,
        user_id=current_user.id
    )

    db.add(new_conversation)
    db.commit()
    db.refresh(new_conversation)

    return new_conversation

@app.get(
    "/conversations",
    response_model=list[ConversationResponse]
)
def get_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conversations = db.query(Conversation).filter(
        Conversation.user_id == current_user.id
    ).order_by(
        Conversation.updated_at.desc()
    ).all()

    return conversations

# Update a conversation's title
@app.patch("/conversations/{conversation_id}", response_model=ConversationResponse)
def update_conversation(
    conversation_id: UUID,
    request: ConversationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found."
        )

    conversation.title = request.title.strip()

    db.commit()
    db.refresh(conversation)

    return conversation

# Get messages for a specific conversation
@app.get(
    "/conversations/{conversation_id}/messages",
    response_model=list[MessageResponse]
)
def get_conversation_messages(
    conversation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify conversation belongs to the authenticated user
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )

    # Fetch messages belonging to the conversation
    messages = db.query(Message).filter(
        Message.conversation_id == conversation_id
    ).order_by(
        Message.created_at.asc()
    ).all()

    return messages

@app.post(
    "/conversations/{conversation_id}/messages",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED
)
def create_message(
    conversation_id: UUID,
    message_data: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify conversation belongs to authenticated user
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )

    # Create message
    new_message = Message(
        conversation_id=conversation_id,
        role=message_data.role,
        content=message_data.content
    )

    db.add(new_message)

    # Update conversation's last updated timestamp
    conversation.updated_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(new_message)

    return new_message

# Delete conversation endpoint
@app.delete(
    "/conversations/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_conversation(
    conversation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )

    db.delete(conversation)
    db.commit()

# Chat endpoint

@app.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not request.message.strip():
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    # Verify that the conversation belongs to the logged-in user
    conversation = db.query(Conversation).filter(
        Conversation.id == request.conversation_id,
        Conversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found."
        )

    try:
        # Retrieve previous messages from PostgreSQL
        previous_messages = db.query(Message).filter(
            Message.conversation_id == request.conversation_id
        ).order_by(Message.created_at.asc()).all()

        # Convert database messages into LangChain messages
        history_messages = []

        for msg in previous_messages:
            if msg.role == "user":
                history_messages.append(
                    HumanMessage(content=msg.content)
                )
            else:
                history_messages.append(
                    AIMessage(content=msg.content)
                )

        # Save the current user message
        user_message = Message(
            conversation_id=request.conversation_id,
            role="user",
            content=request.message.strip()
        )
        
        # Set conversation title from the first user message
        if len(previous_messages) == 0:
            conversation.title = request.message.strip()[:50]
            db.commit()

        db.add(user_message)
        db.commit()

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
            initial_state,
            config={
                "configurable": {
                    "user_id": str(current_user.id)
                }
            }
        )

        # Extract the final answer
        final_message = result["messages"][-1].content
        response_text = extract_response_text(final_message)

        # Extract workflow activity and sources
        steps = result.get("agent_steps", [])
        sources = extract_sources(result["messages"])

        # Save Trove's response
        assistant_message = Message(
            conversation_id=request.conversation_id,
            role="assistant",
            content=response_text
        )

        db.add(assistant_message)

        # Update conversation activity timestamp
        conversation.updated_at = datetime.now(timezone.utc)

        db.commit()

        return ChatResponse(
            response=response_text,
            agent_steps=steps,
            sources=sources
        )

    except Exception as error:
        import traceback

        db.rollback()

        print("CHAT ERROR:", repr(error))
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="An error occurred while processing your question."
        )

# PDF document ingestion endpoint
@app.post("/ingest", response_model=IngestResponse)
async def ingest(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):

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
                file.filename,
                str(current_user.id)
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
async def get_documents(
    current_user: User = Depends(get_current_user)
):

    try:
        documents = await run_in_threadpool(
            list_documents,
            str(current_user.id)
        )

        return documents

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An error occurred while retrieving documents."
        )

# Delete an uploaded document
@app.delete("/documents/{document_id}")
async def remove_document(
    document_id: str,
    current_user: User = Depends(get_current_user)
):

    try:
        deleted_chunks = await run_in_threadpool(
            delete_document,
            document_id,
            str(current_user.id)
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
