from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..core.security import create_access_token, current_user
from ..db import authenticate_user, create_customer

router = APIRouter()


class RegisterRequest(BaseModel):
    email: str = Field(min_length=3, max_length=120)
    name: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=120)
    password: str = Field(min_length=1, max_length=128)


@router.post("/auth/register")
async def register(req: RegisterRequest):
    try:
        user = create_customer(req.email, req.name, req.password)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/auth/login")
async def login(req: LoginRequest):
    user = authenticate_user(req.email, req.password)
    if not user:
        raise HTTPException(401, "Invalid email or password")
    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/auth/me")
async def me(user=Depends(current_user)):
    return {"user": user}
