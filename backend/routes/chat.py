from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.connection import get_db
from database.models import User
from core.security import get_current_user
from schemas.chat import ChatRequest, ChatResponse
from services.chat_service import process_chat

router = APIRouter(tags=["Chat"])

@router.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return await process_chat(
        request,
        db,
        current_user
    )
