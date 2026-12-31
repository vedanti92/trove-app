import os
import tempfile

from pathlib import Path

from fastapi import HTTPException
from starlette.concurrency import run_in_threadpool

from ai.rag import (
    ingest_document,
    list_documents,
    delete_document,
)

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

async def ingest_pdf(file, user_id: str):
    if not file.filename or Path(file.filename).suffix.lower() != ".pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )

    temp_path = None

    try:
        # Save the uploaded PDF in chunks
        with tempfile.NamedTemporaryFile(
            suffix=".pdf",
            delete=False
        ) as temp_file:
            temp_path = temp_file.name
            total_size = 0

            while True:
                chunk = await file.read(1024 * 1024)  # 1 MB

                if not chunk:
                    break

                total_size += len(chunk)

                if total_size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="PDF file size cannot exceed 10 MB."
                    )

                temp_file.write(chunk)

        if total_size == 0:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty."
            )

        # Extract, chunk and store the PDF
        result = await run_in_threadpool(
            ingest_document,
            temp_path,
            file.filename,
            user_id
        )

        return {
            "message": f"Successfully ingested '{file.filename}'",
            "document_id": result["document_id"],
            "chunks_created": result["chunks_created"]
        }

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
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

        await file.close()

async def get_user_documents(user_id: str):
    try:
        return await run_in_threadpool(
            list_documents,
            user_id
        )
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An error occurred while retrieving documents."
        )

async def remove_user_document(document_id: str, user_id: str):
    try:
        deleted_chunks = await run_in_threadpool(
            delete_document,
            document_id,
            user_id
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
