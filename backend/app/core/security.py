import time
import jwt
from fastapi import Header, HTTPException
from .config import settings


def create_access_token(user: dict[str, str]) -> str:
    now = int(time.time())
    payload = {
        "sub": user["id"],
        "email": user.get("email", ""),
        "name": user.get("name", ""),
        "role": user["role"],
        "tenant_id": user.get("tenant_id", "demo-bank"),
        "iat": now,
        "exp": now + settings.jwt_expire_hours * 3600,
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")


async def current_user(authorization: str | None = Header(default=None)) -> dict[str, str]:
    token = (authorization or "").removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(401, "Authentication required")

    # 1. Backward-compatible demo tokens
    demo_user = settings.token_users().get(token)
    if demo_user:
        return dict(demo_user)

    # 2. Signed JWT access token
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        return {
            "id": str(payload["sub"]),
            "email": str(payload.get("email", "")),
            "name": str(payload.get("name", "")),
            "role": str(payload["role"]),
            "tenant_id": str(payload.get("tenant_id", "demo-bank")),
        }
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(401, "Access token expired") from exc
    except Exception as exc:
        raise HTTPException(401, "Invalid authentication token") from exc


def require_staff(user: dict[str, str]) -> None:
    if user["role"] != "staff":
        raise HTTPException(403, "Staff permission required")
