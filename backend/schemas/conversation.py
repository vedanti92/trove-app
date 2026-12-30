from datetime import datetime
from uuid import UUID
from typing import Literal

from pydantic import BaseModel, Field

from .base import ORMBaseSchema

class ConversationCreate(BaseModel):
    title: str = Field(
        default="New Chat",
        min_length=1,
        max_length=255
    )

class ConversationUpdate(BaseModel):
    title: str = Field(
        min_length=1,
        max_length=255
    )

class ConversationResponse(ORMBaseSchema):
    id: UUID
    user_id: UUID
    title: str
    created_at: datetime
    updated_at: datetime

class MessageCreate(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1)

class MessageResponse(ORMBaseSchema):
    id: UUID
    conversation_id: UUID
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime