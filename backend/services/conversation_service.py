from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from database.models import Conversation, Message

def create_conversation(db: Session, user_id: UUID, title: str):
    conversation = Conversation(
        title=title,
        user_id=user_id
    )

    db.add(conversation)
    db.commit()
    db.refresh(conversation)

    return conversation

def get_conversations(db: Session, user_id: UUID):
    return db.query(Conversation).filter(
        Conversation.user_id == user_id
    ).order_by(
        Conversation.updated_at.desc()
    ).all()

def get_owned_conversation(
    db: Session,
    conversation_id: UUID,
    user_id: UUID
):
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == user_id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found"
        )

    return conversation

def update_conversation(
    db: Session,
    conversation_id: UUID,
    user_id: UUID,
    title: str
):
    conversation = get_owned_conversation(
        db, conversation_id, user_id
    )

    conversation.title = title.strip()

    db.commit()
    db.refresh(conversation)

    return conversation

def get_conversation_messages(
    db: Session,
    conversation_id: UUID,
    user_id: UUID
):
    get_owned_conversation(db, conversation_id, user_id)

    return db.query(Message).filter(
        Message.conversation_id == conversation_id
    ).order_by(
        Message.created_at.asc()
    ).all()

def create_message(
    db: Session,
    conversation_id: UUID,
    user_id: UUID,
    role: str,
    content: str
):
    conversation = get_owned_conversation(
        db, conversation_id, user_id
    )

    message = Message(
        conversation_id=conversation_id,
        role=role,
        content=content
    )

    db.add(message)
    conversation.updated_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(message)

    return message

def delete_conversation(
    db: Session,
    conversation_id: UUID,
    user_id: UUID
):
    conversation = get_owned_conversation(
        db, conversation_id, user_id
    )

    db.delete(conversation)
    db.commit()
