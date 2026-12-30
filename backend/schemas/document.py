from pydantic import BaseModel

class IngestResponse(BaseModel):
    message: str
    document_id: str
    chunks_created: int

class DocumentResponse(BaseModel):
    document_id: str
    source: str
    chunks_count: int