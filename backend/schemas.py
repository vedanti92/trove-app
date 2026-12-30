
from datetime import datetime
from uuid import UUID
from typing import Literal

from pydantic import BaseModel, Field, ConfigDict

# Base schema for reading SQLAlchemy models
class ORMBaseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

# User registration schema
class UserCreate(BaseModel):
    email: str = Field(
        min_length=5,
        max_length=255
    )

    password: str = Field(
        min_length=8,
        max_length=128
    )

# User login schema
class UserLogin(BaseModel):
    email: str = Field(
        min_length=5,
        max_length=255
    )

    password: str = Field(
        min_length=1,
        max_length=128
    )

# User response schema
class UserResponse(ORMBaseSchema):
    id: UUID
    email: str
    created_at: datetime

# Conversation creation schema
class ConversationCreate(BaseModel):
    title: str = Field(
        default="New Chat",
        min_length=1,
        max_length=255
    )
    
# Conversation update schema
class ConversationUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=255)

# Conversation response schema
class ConversationResponse(ORMBaseSchema):
    id: UUID
    user_id: UUID
    title: str
    created_at: datetime
    updated_at: datetime

# Message creation schema
class MessageCreate(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1)

# Message response schema
class MessageResponse(ORMBaseSchema):
    id: UUID
    conversation_id: UUID
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime

# Authentication token response schema
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"