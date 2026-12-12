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


class GoogleAuthRequest(BaseModel):
    id_token: str = Field(min_length=10)


@router.post("/auth/google")
async def google_auth(req: GoogleAuthRequest):
    """Verify Firebase ID token cryptographically and issue a Credora customer JWT."""
    try:
        import firebase_admin
        from firebase_admin import auth as fb_auth

        if not firebase_admin._apps:
            firebase_admin.initialize_app()
        decoded = fb_auth.verify_id_token(req.id_token)
    except Exception as exc:
        raise HTTPException(401, "Invalid or expired Firebase ID token") from exc

    uid = str(decoded.get("uid") or decoded.get("sub") or "")
    email = str(decoded.get("email") or f"{uid}@google.credora").lower()
    name = str(decoded.get("name") or "Google User")
    if not uid:
        raise HTTPException(401, "Firebase token missing subject")

    try:
        user = create_customer(email, name, f"firebase_{uid}")
    except ValueError:
        from ..db import get_conn
        with get_conn() as conn:
            row = conn.execute(
                "SELECT id, email, name, role, tenant_id FROM users WHERE email = ?",
                (email,),
            ).fetchone()
        user = dict(row)
        user["role"] = "customer"  # Never elevate Google sign-in to staff

    token = create_access_token(user)
    return {"access_token": token, "token_type": "bearer", "user": user}
