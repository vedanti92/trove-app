from uuid import UUID

from pydantic import BaseModel, Field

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