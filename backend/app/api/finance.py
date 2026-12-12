import re
from typing import Any
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from ..core.security import current_user
from ..db import get_finance_state, save_finance_state
from ..llm import generate

router = APIRouter()


class FinanceStatePayload(BaseModel):
    data: dict[str, Any]


class CoachRequest(BaseModel):
    query: str = Field(min_length=1, max_length=1000)
    summary: str = ""
    history: list[dict[str, str]] = []


def classify_coach_intent(query: str) -> str:
    q = query.strip()
    if re.fullmatch(
        r"\s*(hey|hi|hello|good morning|good afternoon|good evening|how are you)[!.\s?]*",
        q,
        re.I,
    ):
        return "GREETING"
    if re.fullmatch(
        r"\s*(thank you|thanks|okay|ok|that'?s helpful|got it|cool|great|bye|goodbye)[!.\s?]*",
        q,
        re.I,
    ):
        return "GENERAL_CONVERSATION"
    if re.search(
        r"\b(analyze my spending|summarize my finances|how am i doing financially|complete financial overview|overview of my finances)\b",
        q,
        re.I,
    ):
        return "FINANCIAL_ANALYSIS"
    if re.search(
        r"\b(my|where am i|how much did i|am i exceeding|reduce my|save more|next month)\b",
        q,
        re.I,
    ):
        return "SPECIFIC_FINANCIAL_QUESTION"
    return "FINANCIAL_GUIDANCE"


@router.get("/finance/state")
async def read_finance_state(user=Depends(current_user)):
    state = get_finance_state(user["id"])
    return state or {"data": None, "updated_at": None}


@router.put("/finance/state")
async def write_finance_state(payload: FinanceStatePayload, user=Depends(current_user)):
    updated_at = save_finance_state(user["id"], payload.data)
    return {"status": "saved", "updated_at": updated_at}


@router.post("/finance/coach")
async def finance_coach(req: CoachRequest, user=Depends(current_user)):
    intent = classify_coach_intent(req.query)

    if intent == "GREETING":
        q_low = req.query.strip().lower()
        if "how are you" in q_low:
            reply = "I'm doing great, thanks for asking! How can I help with your budget, expenses, or savings goals today?"
        else:
            reply = (
                "Hey! I'm your Credora AI Finance Coach. I can help you understand your spending, "
                "manage budgets, and work towards your savings goals. What would you like to explore?"
            )
        return {"answer": reply, "intent": intent, "status": "success"}

    if intent == "GENERAL_CONVERSATION":
        q_low = req.query.strip().lower()
        if "bye" in q_low:
            reply = "Goodbye! Come back anytime you want to review your finances."
        else:
            reply = "You're welcome! Let me know if you'd like to check anything else."
        return {"answer": reply, "intent": intent, "status": "success"}

    system_prompt = (
        "You are Credora AI Finance Coach, a friendly, concise conversational assistant. "
        "Answer ONLY the exact question asked. Do not dump the full financial summary unless requested. "
        "Never invent transaction values, savings, income, or goals. "
        "If relevant data is unavailable, state that clearly."
    )

    if intent == "FINANCIAL_GUIDANCE":
        prompt = f"Question: {req.query}\nProvide clear, concise general financial guidance without dumping personal account numbers."
    else:
        prompt = (
            f"Intent: {intent}\n"
            f"User Financial Context:\n{req.summary or 'No saved financial data available.'}\n\n"
            f"Question: {req.query}"
        )

    try:
        text, model = await generate(prompt, "LOW_DIRECT", system_prompt=system_prompt)
        return {"answer": text, "model": model, "intent": intent, "status": "success"}
    except RuntimeError as exc:
        return {"answer": None, "intent": intent, "status": "provider_unavailable", "detail": str(exc)}
