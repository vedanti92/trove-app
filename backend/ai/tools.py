from langchain_core.tools import tool
from langchain_core.runnables import RunnableConfig

from .rag import search_documents

@tool(response_format="content_and_artifact")
def search_knowledge_base(
    query: str,
    config: RunnableConfig
) -> tuple[str, list[dict]]:
    """
    Search the authenticated user's knowledge base for relevant information.

    Retrieve relevant content from the user's previously uploaded
    research documents before answering questions.
    """

    if not query or not query.strip():
        return "Please provide a valid search query.", []

    user_id = config.get("configurable", {}).get("user_id")

    if not user_id:
        return "Unable to identify the authenticated user.", []

    results = search_documents(
        query.strip(),
        user_id=user_id,
        n_results=3
    )

    if not results:
        return "No relevant documents found in the knowledge base.", []

    context_parts = []

    for result in results:
        source = result.get("source", "Unknown")
        page_number = result.get("page_number", "Unknown")
        chunk_id = result.get("id", "Unknown")
        content = result.get("content", "")

        context = (
            f"[Source: {source} | "
            f"Page: {page_number} | "
            f"Chunk ID: {chunk_id}]\n"
            f"{content}"
        )

        context_parts.append(context)

    sources = [
        {
            "source": result.get("source", "Unknown"),
            "page_number": result.get("page_number"),
            "document_id": result.get("document_id")
        }
        for result in results
    ]

    return "\n\n---\n\n".join(context_parts), sources
