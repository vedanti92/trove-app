
from langchain_core.tools import tool
from rag import search_documents


@tool
def search_knowledge_base(query: str) -> str:
    """
    Search the knowledge base for relevant information.

    Use this tool to retrieve relevant content from previously
    uploaded research documents before answering questions.
    """

    if not query or not query.strip():
        return "Please provide a valid search query."

    results = search_documents(query.strip(), n_results=3)

    if not results:
        return "No relevant documents found in the knowledge base."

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

    return "\n\n---\n\n".join(context_parts)


@tool
def format_citations(sources: str) -> str:
    """
    Format source references into a clean citation list.

    Use this tool to format the source references retrieved
    from the knowledge base.
    """

    if not sources or not sources.strip():
        return "No sources available to cite."

    source_list = [
        source.strip()
        for source in sources.split(",")
        if source.strip()
    ]

    # Remove duplicate sources while preserving their order
    unique_sources = list(dict.fromkeys(source_list))

    if not unique_sources:
        return "No sources available to cite."

    formatted = "\n".join(
        f"- {source}" for source in unique_sources
    )

    return f"Sources:\n{formatted}"