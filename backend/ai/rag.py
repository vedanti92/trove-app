import chromadb
import hashlib

from chromadb.config import Settings
from pathlib import Path
from uuid import uuid4
from pypdf import PdfReader
from langchain_text_splitters import RecursiveCharacterTextSplitter

# Create a persistent ChromaDB client that saves data to disk
BACKEND_DIR = Path(__file__).resolve().parent.parent
CHROMA_DB_PATH = BACKEND_DIR / "chroma_db"

def get_chroma_client():
    client = chromadb.PersistentClient(
        path=str(CHROMA_DB_PATH),
        settings=Settings(anonymized_telemetry=False)
    )
    return client

# Get or create the vector collection with cosine similarity
def get_or_create_collection(client):
    collection = client.get_or_create_collection(
        name="research_knowledge_base",
        metadata={"hnsw:space": "cosine"}
    )
    return collection

# Calculate SHA-256 hash of a PDF file
def calculate_file_hash(file_path):
    sha256 = hashlib.sha256()

    with open(file_path, "rb") as file:
        for chunk in iter(lambda: file.read(8192), b""):
            sha256.update(chunk)

    return sha256.hexdigest()

# Extract text from a PDF file and return a list of pages with their content
def extract_pdf_pages(file_path):
    file_path = Path(file_path)

    if not file_path.is_file():
        raise FileNotFoundError(f"PDF file not found: {file_path}")

    reader = PdfReader(file_path)

    pages = []

    for page_number, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""

        if text.strip():
            pages.append({
                "page_number": page_number,
                "content": text.strip()
            })

    if not pages:
        raise ValueError(
            "No extractable text found in the PDF."
        )

    return pages

# Split text into overlapping chunks for better retrieval
def chunk_text(text, chunk_size=1000, chunk_overlap=200):
    if not isinstance(text, str) or not text.strip():
        return []

    if chunk_size <= 0:
        raise ValueError("Chunk size must be greater than zero.")

    if chunk_overlap < 0 or chunk_overlap >= chunk_size:
        raise ValueError(
            "Chunk overlap must be non-negative and smaller than chunk size."
        )

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", ". ", " ", ""]
    )

    return splitter.split_text(text)

# Check whether a PDF has already been uploaded
def is_duplicate_document(collection, file_hash, user_id):
    results = collection.get(
        where={
            "$and": [
                {"file_hash": file_hash},
                {"user_id": str(user_id)}
            ]
        },
        include=["metadatas"],
        limit=1
    )

    return bool(results["ids"])

# Ingest a document by chunking it and storing in ChromaDB
def ingest_document(file_path, source_name, user_id):
    # Calculate the file hash before processing
    file_hash = calculate_file_hash(file_path)

    # Connect to ChromaDB
    client = get_chroma_client()
    collection = get_or_create_collection(client)

    # Prevent duplicate uploads
    if is_duplicate_document(collection, file_hash, user_id):
        raise ValueError(
            "This PDF has already been uploaded."
        )

    # Extract text from the PDF
    pages = extract_pdf_pages(file_path)

    # Generate a unique ID for this document
    document_id = str(uuid4())

    documents = []
    metadatas = []
    ids = []

    chunk_index = 0

    # Process each PDF page separately
    for page in pages:
        chunks = chunk_text(page["content"])

        for chunk in chunks:
            documents.append(chunk)

            metadatas.append({
                "document_id": document_id,
                "user_id": str(user_id),
                "source": source_name or Path(file_path).name,
                "file_hash": file_hash,
                "page_number": page["page_number"],
                "chunk_index": chunk_index
            })

            ids.append(f"{document_id}_{chunk_index}")

            chunk_index += 1

    if not documents:
        raise ValueError("No extractable text found in the PDF.")

    # Store chunks and metadata in ChromaDB
    collection.upsert(
        documents=documents,
        metadatas=metadatas,
        ids=ids
    )

    return {
        "document_id": document_id,
        "source": source_name or Path(file_path).name,
        "chunks_created": len(documents)
    }

# Search the vector database for chunks matching a query
def search_documents(query, user_id, n_results=3):
    if not query or not query.strip():
        raise ValueError("Search query cannot be empty.")

    if n_results < 1:
        raise ValueError("Number of results must be at least 1.")

    client = get_chroma_client()
    collection = get_or_create_collection(client)

    user_filter = {"user_id": str(user_id)}

    total_chunks = len(
        collection.get(
            where=user_filter,
            include=[]
        )["ids"]
    )

    if total_chunks == 0:
        return []

    # Never request more results than available chunks
    n_results = min(n_results, total_chunks)

    results = collection.query(
        query_texts=[query.strip()],
        n_results=n_results,
        where=user_filter,
        include=["documents", "metadatas", "distances"]
    )

    formatted_results = []

    for i, chunk_id in enumerate(results["ids"][0]):
        metadata = results["metadatas"][0][i] or {}

        formatted_results.append({
            "id": chunk_id,
            "document_id": metadata.get("document_id"),
            "content": results["documents"][0][i],
            "source": metadata.get("source", "Unknown"),
            "page_number": metadata.get("page_number"),
            "chunk_index": metadata.get("chunk_index"),
            "distance": results["distances"][0][i]
        })

    return formatted_results

# List all ingested documents
def list_documents(user_id):
    client = get_chroma_client()
    collection = get_or_create_collection(client)

    results = collection.get(
        where={"user_id": str(user_id)},
        include=["metadatas"]
    )

    documents = {}

    for metadata in results["metadatas"]:
        if not metadata:
            continue

        document_id = metadata.get("document_id")

        if not document_id:
            continue

        if document_id not in documents:
            documents[document_id] = {
                "document_id": document_id,
                "source": metadata.get("source", "Unknown"),
                "chunks_count": 0
            }

        documents[document_id]["chunks_count"] += 1

    return list(documents.values())

# Delete a document and all its associated chunks from the database
def delete_document(document_id, user_id):
    if not document_id or not document_id.strip():
        raise ValueError("Document ID cannot be empty.")

    client = get_chroma_client()
    collection = get_or_create_collection(client)

    # Find all chunks belonging to this document
    results = collection.get(
        where={
            "$and": [
                {"document_id": document_id},
                {"user_id": str(user_id)}
            ]
        },
        include=["metadatas"]
    )

    chunk_ids = results["ids"]

    if not chunk_ids:
        return 0

    # Delete all associated chunks and their hash metadata
    collection.delete(ids=chunk_ids)

    return len(chunk_ids)