from fastapi import APIRouter,Depends
from ..core.security import current_user
from ..models.schemas import ChatRequest
from ..services.query_service import answer
router=APIRouter()
@router.post("/chat")
async def chat(req:ChatRequest,user=Depends(current_user)): return await answer(req.query,user)
@router.get("/chat/history")
async def history(user=Depends(current_user)): return {"session_id":"default","messages":[]}
