from fastapi import APIRouter,Depends
from ..core.security import current_user,require_staff
from ..models.schemas import FAQRequest
from ..stores import store
router=APIRouter()
@router.post("/admin/faqs")
async def add_faq(req:FAQRequest,user=Depends(current_user)):
    require_staff(user); await store.add_faq(req.model_dump()); return {"status":"created"}
@router.post("/admin/cache/invalidate")
async def invalidate(document_id:str,user=Depends(current_user)):
    require_staff(user); await store.invalidate(document_id); return {"status":"invalidated"}
