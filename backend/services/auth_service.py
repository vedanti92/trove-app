from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from database.models import User
from core.security import (
    hash_password,
    verify_password,
    create_access_token,
)

def register_user(db: Session, email: str, password: str):
    # Check if user already exists
    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )

    # Hash password and create user
    new_user = User(
        email=email,
        hashed_password=hash_password(password)
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user

def login_user(db: Session, email: str, password: str):
    # Find user by email
    user = db.query(User).filter(
        User.email == email
    ).first()

    # Check if account exists
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No account found with this email."
        )

    # Verify password
    if not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect password."
        )

    return {
        "access_token": create_access_token(user.id),
        "token_type": "bearer"
    }
