from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import admin, auth, chat, documents, finance, health
from .core.config import settings
from .db import init_db
from .services.bootstrap import seed_if_needed

app = FastAPI(title=settings.app_name)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(health.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")
app.include_router(documents.router, prefix="/api/v1")
app.include_router(finance.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")


@app.on_event("startup")
async def startup():
    init_db()
    try:
        await seed_if_needed()
    except RuntimeError as exc:
        print(f"RAG startup warning: {exc}")


@app.get("/")
async def root():
    return {"name": settings.app_name, "docs": "/docs", "demo_mode": True}
