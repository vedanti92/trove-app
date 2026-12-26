import chromadb
from chromadb.config import Settings


# Create a persistent ChromaDB client that saves data to disk
def get_chroma_client():
    client = chromadb.PersistentClient(
        path="./chroma_db",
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

# Split text into overlapping chunks for better retrieval
def chunk_text(text, chunk_size=500, overlap=50):
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        chunks.append(chunk)
        start = end - overlap
    return chunks


# Ingest a document by chunking it and storing in ChromaDB
def ingest_document(title, content):
    client = get_chroma_client()
    collection = get_or_create_collection(client)

    chunks = chunk_text(content)
    documents = []
    metadatas = []
    ids = []

    existing_count = collection.count()

    for i, chunk in enumerate(chunks):
        doc_id = f"{title.replace(' ', '_').lower()}_{existing_count + i}"
        documents.append(chunk)
        metadatas.append({"source": title, "chunk_index": i})
        ids.append(doc_id)

    collection.upsert(documents=documents, metadatas=metadatas, ids=ids)
    return len(chunks)

# Search the vector database for chunks matching a query
def search_documents(query, n_results=3):
    client = get_chroma_client()
    collection = get_or_create_collection(client)

    if collection.count() == 0:
        return []

    results = collection.query(
        query_texts=[query],
        n_results=n_results,
        include=["documents", "metadatas", "distances"]
    )

    formatted_results = []
    for i in range(len(results["ids"][0])):
        formatted_results.append({
            "id": results["ids"][0][i],
            "content": results["documents"][0][i],
            "source": results["metadatas"][0][i].get("source", "Unknown"),
            "distance": results["distances"][0][i]
        })

    return formatted_results