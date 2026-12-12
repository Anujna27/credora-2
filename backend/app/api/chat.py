from fastapi import APIRouter, Depends, HTTPException

from ..core.security import current_user
from ..db import (
    delete_conversation,
    ensure_conversation,
    get_conversation_messages,
    list_conversations,
    save_message,
)
from ..models.schemas import ChatRequest
from ..services.query_service import answer

router = APIRouter()


@router.post("/chat")
async def chat(req: ChatRequest, user=Depends(current_user)):
    try:
        cid = ensure_conversation(user["id"], req.session_id, req.query)
    except PermissionError as exc:
        raise HTTPException(403, str(exc)) from exc

    save_message(cid, user["id"], "user", req.query)
    resp = await answer(req.query, user, session_id=cid)
    resp.session_id = cid
    save_message(
        cid,
        user["id"],
        "assistant",
        resp.answer,
        route=resp.route,
        cached=resp.cached,
        confidence=resp.confidence,
        status=resp.status,
        sources=[s.model_dump() for s in resp.sources],
    )
    return resp


@router.get("/chat/history")
async def history(session_id: str | None = None, user=Depends(current_user)):
    conversations = list_conversations(user["id"])
    messages: list[dict] = []
    if session_id:
        try:
            messages = get_conversation_messages(user["id"], session_id)
        except PermissionError as exc:
            raise HTTPException(403, str(exc)) from exc
    return {
        "session_id": session_id,
        "conversations": conversations,
        "messages": messages,
    }


@router.delete("/chat/history/{session_id}")
async def delete_history(session_id: str, user=Depends(current_user)):
    try:
        deleted = delete_conversation(user["id"], session_id)
    except PermissionError as exc:
        raise HTTPException(403, str(exc)) from exc
    if not deleted:
        raise HTTPException(404, "Conversation not found")
    return {"status": "deleted", "session_id": session_id}
