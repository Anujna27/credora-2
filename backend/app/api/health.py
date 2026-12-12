from fastapi import APIRouter
from ..core.config import settings
from ..stores import store

router = APIRouter()


@router.get("/health")
async def health():
    try:
        from ..embeddings import _model
        _model()
        embedding = f"ready ({settings.embedding_model})"
    except Exception as exc:
        embedding = f"unavailable ({settings.embedding_model}): {exc}"

    return {
        "status": "ok",
        "redis": (
            "connected"
            if store.redis_available
            else "unavailable (in-memory fallback)"
        ),
        "backend": store.backend_mode,
        "llama_index_redis": "ready" if store.llama_index_ready else "unavailable",
        "embedding_model": embedding,
        "faq_count": await store.faq_count(),
        "document_count": await store.doc_count(),
    }
