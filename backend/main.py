import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from langchain_core.messages import HumanMessage

from agent import agent_graph
from rag import ingest_document, search_documents

# Load environment variables from .env
load_dotenv()

# Create the FastAPI application
app = FastAPI(title="AI Research Agent API")

# Allow the Next.js frontend to call this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Define the shape of incoming and outgoing data
class ChatRequest(BaseModel):
    message: str


class IngestRequest(BaseModel):
    title: str
    content: str


class ChatResponse(BaseModel):
    response: str
    agent_steps: list


class IngestResponse(BaseModel):
    message: str
    chunks_created: int
    
@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    try:
        # Build the initial state for the LangGraph agent
        initial_state = {
            "messages": [HumanMessage(content=request.message)],
            "agent_steps": [{"type": "start", "query": request.message}]
        }

        # Run the agent graph to completion
        result = agent_graph.invoke(initial_state)

        # Extract the final answer and reasoning steps
        final_message = result["messages"][-1].content

        # Extract text from Gemini's response
        if isinstance(final_message, list):
            final_message = "".join(
                block.get("text", "")
                for block in final_message
                if isinstance(block, dict) and block.get("type") == "text"
            )
        steps = result.get("agent_steps", [])

        return ChatResponse(response=final_message, agent_steps=steps)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@app.post("/ingest", response_model=IngestResponse)
async def ingest(request: IngestRequest):
    try:
        # Chunk and store the document in ChromaDB
        chunks_count = ingest_document(request.title, request.content)
        return IngestResponse(
            message=f"Successfully ingested '{request.title}'",
            chunks_created=chunks_count
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/health")
async def health():
    return {"status": "healthy", "agent": "ready"}