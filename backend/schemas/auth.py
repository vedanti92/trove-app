from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from .base import ORMBaseSchema

class UserCreate(BaseModel):
    email: str = Field(
        min_length=5,
        max_length=255
    )
    password: str = Field(
        min_length=8,
        max_length=128
    )

class UserLogin(BaseModel):
    email: str = Field(
        min_length=5,
        max_length=255
    )
    password: str = Field(
        min_length=1,
        max_length=128
    )

class UserResponse(ORMBaseSchema):
    id: UUID
    email: str
    created_at: datetime

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"