from fastapi import Header, HTTPException
from .config import settings


async def current_user(authorization: str | None = Header(default=None)) -> dict[str, str]:
    token = (authorization or "").removeprefix("Bearer ").strip()
    user = settings.token_users().get(token)
    if not user:
        raise HTTPException(401, "Use a configured DEMO-ONLY bearer token")
    return dict(user)


def require_staff(user: dict[str, str]) -> None:
    if user["role"] != "staff":
        raise HTTPException(403, "Staff permission required")
