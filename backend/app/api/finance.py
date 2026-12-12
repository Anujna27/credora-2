from typing import Any
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from ..core.security import current_user
from ..db import get_finance_state, save_finance_state

router = APIRouter()


class FinanceStatePayload(BaseModel):
    data: dict[str, Any]


@router.get("/finance/state")
async def read_finance_state(user=Depends(current_user)):
    state = get_finance_state(user["id"])
    return state or {"data": None, "updated_at": None}


@router.put("/finance/state")
async def write_finance_state(payload: FinanceStatePayload, user=Depends(current_user)):
    updated_at = save_finance_state(user["id"], payload.data)
    return {"status": "saved", "updated_at": updated_at}
