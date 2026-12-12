from functools import lru_cache
from .core.config import settings

@lru_cache(maxsize=1)
def _model():
    try:
        from sentence_transformers import SentenceTransformer
        return SentenceTransformer(settings.embedding_model)
    except Exception as exc:
        raise RuntimeError(f"Embedding model unavailable ({settings.embedding_model}): {exc}") from exc

def embed(text):
    vector=_model().encode(text,normalize_embeddings=True,show_progress_bar=False)
    if len(vector)!=settings.embedding_dim: raise RuntimeError(f"Embedding dimension mismatch: expected {settings.embedding_dim}, got {len(vector)}")
    return vector.tolist()

def embed_many(texts):
    vectors=_model().encode(texts,normalize_embeddings=True,show_progress_bar=False)
    if any(len(v)!=settings.embedding_dim for v in vectors): raise RuntimeError("Embedding dimension mismatch")
    return [v.tolist() for v in vectors]

def cosine(a,b):
    return sum(x*y for x,y in zip(a,b)) / ((sum(x*x for x in a)**.5)*(sum(y*y for y in b)**.5) or 1)
