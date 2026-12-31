def extract_response_text(content):
    # Convert Gemini response content into readable text
    if isinstance(content, str):
        return content

    if isinstance(content, list):
        return "".join(
            block.get("text", "")
            for block in content
            if isinstance(block, dict)
            and block.get("type") == "text"
        )

    return str(content)

def extract_sources(messages):
    # Extract and deduplicate source references
    sources = {}

    for message in messages:
        artifact = getattr(message, "artifact", None)

        if not isinstance(artifact, list):
            continue

        for source in artifact:
            filename = source.get("source", "Unknown")
            document_id = source.get("document_id")
            page_number = source.get("page_number")

            key = document_id or filename

            if key not in sources:
                sources[key] = {
                    "source": filename,
                    "pages": [],
                    "document_id": document_id
                }

            if page_number is not None:
                if page_number not in sources[key]["pages"]:
                    sources[key]["pages"].append(page_number)

    for source in sources.values():
        source["pages"].sort()

    return list(sources.values())

from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from langchain_core.messages import HumanMessage, AIMessage

from ai.agent import agent_graph
from database.models import User, Conversation, Message
from schemas.chat import ChatRequest, ChatResponse

async def process_chat(
    request: ChatRequest,
    db: Session,
    current_user: User
):
    if not request.message.strip():
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    # Verify conversation ownership
    conversation = db.query(Conversation).filter(
        Conversation.id == request.conversation_id,
        Conversation.user_id == current_user.id
    ).first()

    if not conversation:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found."
        )

    try:
        # Check whether this is the first message
        has_previous_messages = db.query(Message.id).filter(
            Message.conversation_id == request.conversation_id
        ).first() is not None

        # Retrieve the latest 20 messages
        previous_messages = db.query(Message).filter(
            Message.conversation_id == request.conversation_id
        ).order_by(
            Message.created_at.desc()
        ).limit(20).all()

        # Restore chronological order
        previous_messages.reverse()

        # Convert database messages into LangChain messages
        history_messages = []

        for msg in previous_messages:
            if msg.role == "user":
                history_messages.append(
                    HumanMessage(content=msg.content)
                )
            else:
                history_messages.append(
                    AIMessage(content=msg.content)
                )

        # Save the current user message
        user_message = Message(
            conversation_id=request.conversation_id,
            role="user",
            content=request.message.strip()
        )

        # Set conversation title from the first user message
        if not has_previous_messages:
            conversation.title = request.message.strip()[:50]
            db.commit()

        db.add(user_message)
        db.commit()

        # Prepare the initial LangGraph state
        initial_state = {
            "messages": history_messages + [
                HumanMessage(content=request.message.strip())
            ],
            "agent_steps": [
                {
                    "type": "start",
                    "query": request.message.strip()
                }
            ]
        }

        # Execute the agent without blocking the event loop
        result = await run_in_threadpool(
            agent_graph.invoke,
            initial_state,
            config={
                "configurable": {
                    "user_id": str(current_user.id)
                },
                "recursion_limit": 15
            }
        )

        # Extract the final answer
        final_message = result["messages"][-1].content
        response_text = extract_response_text(final_message)

        # Extract workflow activity and sources
        steps = result.get("agent_steps", [])
        sources = extract_sources(result["messages"])

        # Save Trove's response
        assistant_message = Message(
            conversation_id=request.conversation_id,
            role="assistant",
            content=response_text
        )

        db.add(assistant_message)

        # Update conversation activity timestamp
        conversation.updated_at = datetime.now(timezone.utc)

        db.commit()

        return ChatResponse(
            response=response_text,
            agent_steps=steps,
            sources=sources
        )

    except Exception as error:
        import traceback

        db.rollback()

        print("CHAT ERROR:", repr(error))
        traceback.print_exc()

        raise HTTPException(
            status_code=500,
            detail="An error occurred while processing your question."
        )
