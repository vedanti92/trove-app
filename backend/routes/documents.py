from fastapi import APIRouter, Depends, UploadFile, File

from database.models import User
from core.security import get_current_user
from schemas.document import IngestResponse, DocumentResponse
from services.document_service import (
    ingest_pdf,
    get_user_documents,
    remove_user_document,
)

router = APIRouter(tags=["Documents"])

@router.post("/ingest", response_model=IngestResponse)
async def ingest(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    return await ingest_pdf(
        file,
        str(current_user.id)
    )

@router.get(
    "/documents",
    response_model=list[DocumentResponse]
)
async def get_documents(
    current_user: User = Depends(get_current_user)
):
    return await get_user_documents(
        str(current_user.id)
    )

@router.delete("/documents/{document_id}")
async def remove_document(
    document_id: str,
    current_user: User = Depends(get_current_user)
):
    return await remove_user_document(
        document_id,
        str(current_user.id)
    )
