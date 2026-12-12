import json
import re
import struct
import time

from .core.config import settings
from .embeddings import cosine, embed, embed_many

DOC_FIELDS = (
    "document_id",
    "document_name",
    "chunk_id",
    "page_number",
    "category",
    "version",
    "effective_date",
    "last_verified_date",
    "institution",
    "product_name",
    "source_url",
    "access_level",
    "tenant_id",
    "owner_id",
)

_TAG_SPECIAL_RE = re.compile(r"([,.<>{}\[\]\"':;!@#$%^&*()\-+=~/\\| ])")


def _escape_tag(value: str) -> str:
    return _TAG_SPECIAL_RE.sub(r"\\\1", str(value))


def is_authorized(doc: dict, user: dict) -> bool:
    """Enforce PUBLIC, CUSTOMER, and INTERNAL document access rules."""
    tenant_id = doc.get("tenant_id", "public")
    if tenant_id not in ("public", user.get("tenant_id")):
        return False

    level = str(doc.get("access_level", "PUBLIC")).upper()
    if level == "PUBLIC":
        return True
    if level == "CUSTOMER":
        return doc.get("owner_id") == user.get("id")
    if level == "INTERNAL":
        return user.get("role") == "staff"
    return False


def _build_redis_auth_filter(user: dict, category: str | None = None) -> str:
    uid = _escape_tag(user.get("id", ""))
    tid = _escape_tag(user.get("tenant_id", ""))
    tenant_clause = f"(@tenant_id:{{public}}|@tenant_id:{{{tid}}})"
    if user.get("role") == "staff":
        access_clause = (
            f"(@access_level:{{PUBLIC}}|@access_level:{{INTERNAL}}"
            f"|(@access_level:{{CUSTOMER}} @owner_id:{{{uid}}}))"
        )
    else:
        access_clause = (
            f"(@access_level:{{PUBLIC}}"
            f"|(@access_level:{{CUSTOMER}} @owner_id:{{{uid}}}))"
        )
    if category:
        cat = _escape_tag(category)
        return f"({access_clause} {tenant_clause} @category:{{{cat}}})"
    return f"({access_clause} {tenant_clause})"


class Store:
    def __init__(self):
        self.redis = None
        self.faqs: list[dict] = []
        self.docs: list[dict] = []
        self.redis_available: bool = False
        self.llama_index_ready: bool = False

    @property
    def backend_mode(self) -> str:
        return "redis" if self.redis_available else "in_memory_fallback"

    async def connect(self) -> None:
        try:
            import redis.asyncio as redis

            self.redis = redis.from_url(settings.redis_url, decode_responses=False)
            await self.redis.ping()

            try:
                await self.redis.execute_command(
                    "FT.CREATE",
                    "faq_idx",
                    "ON",
                    "HASH",
                    "PREFIX",
                    "1",
                    "faq:",
                    "SCHEMA",
                    "text",
                    "TEXT",
                    "document_id",
                    "TAG",
                    "version",
                    "TAG",
                    "embedding",
                    "VECTOR",
                    "HNSW",
                    "6",
                    "TYPE",
                    "FLOAT32",
                    "DIM",
                    str(settings.embedding_dim),
                    "DISTANCE_METRIC",
                    "COSINE",
                )
            except Exception as exc:
                if "Index already exists" not in str(exc):
                    raise

            try:
                await self.redis.execute_command(
                    "FT.CREATE",
                    "doc_idx",
                    "ON",
                    "HASH",
                    "PREFIX",
                    "1",
                    "doc:",
                    "SCHEMA",
                    "text",
                    "TEXT",
                    "document_id",
                    "TAG",
                    "document_name",
                    "TAG",
                    "chunk_id",
                    "TAG",
                    "page_number",
                    "NUMERIC",
                    "category",
                    "TAG",
                    "version",
                    "TAG",
                    "effective_date",
                    "TAG",
                    "access_level",
                    "TAG",
                    "tenant_id",
                    "TAG",
                    "owner_id",
                    "TAG",
                    "embedding",
                    "VECTOR",
                    "HNSW",
                    "6",
                    "TYPE",
                    "FLOAT32",
                    "DIM",
                    str(settings.embedding_dim),
                    "DISTANCE_METRIC",
                    "COSINE",
                )
            except Exception as exc:
                if "Index already exists" not in str(exc):
                    raise

            self.redis_available = True
            self._probe_llama_index()
        except Exception:
            self.redis = None
            self.redis_available = False
            self.llama_index_ready = False

    def _probe_llama_index(self) -> None:
        try:
            from llama_index.core.schema import TextNode  # noqa: F401
            from llama_index.vector_stores.redis import RedisVectorStore  # noqa: F401

            self.llama_index_ready = True
        except Exception:
            self.llama_index_ready = False

    def _key(self, prefix: str, item: dict) -> str:
        return f"{prefix}{item['document_id']}:{item.get('chunk_id', item.get('question', 'item'))}"

    async def faq_count(self) -> int:
        if self.redis_available and self.redis:
            try:
                res = await self.redis.execute_command("FT.SEARCH", "faq_idx", "*", "LIMIT", "0", "0")
                return int(res[0])
            except Exception:
                pass
        return len(self.faqs)

    async def doc_count(self) -> int:
        if self.redis_available and self.redis:
            try:
                res = await self.redis.execute_command("FT.SEARCH", "doc_idx", "*", "LIMIT", "0", "0")
                return int(res[0])
            except Exception:
                pass
        return len(self.docs)

    async def add_faq(self, item: dict) -> None:
        vec = embed(item["question"])
        record = {**item, "vector": vec, "created_at": time.time()}
        self.faqs = [x for x in self.faqs if x["question"] != record["question"]]
        self.faqs.append(record)
        if self.redis_available and self.redis:
            await self.redis.hset(
                self._key("faq:", record),
                mapping={
                    "text": record["question"],
                    "embedding": struct.pack(f"<{len(vec)}f", *vec),
                    "document_id": str(record["document_id"]),
                    "version": str(record["version"]),
                    "payload": json.dumps(
                        {k: v for k, v in record.items() if k != "vector"}
                    ),
                },
            )

    async def search_faq(self, q: str):
        qv = embed(q)
        if self.redis_available and self.redis:
            try:
                rows = await self.redis.execute_command(
                    "FT.SEARCH",
                    "faq_idx",
                    "*=>[KNN 1 @embedding $vec AS score]",
                    "PARAMS",
                    "2",
                    "vec",
                    struct.pack(f"<{len(qv)}f", *qv),
                    "SORTBY",
                    "score",
                    "ASC",
                    "RETURN",
                    "2",
                    "payload",
                    "score",
                    "DIALECT",
                    "2",
                )
                if rows and rows[0]:
                    fields = rows[2]
                    payload = fields.get(b"payload", b"{}")
                    score = 1.0 - float(fields.get(b"score", b"1"))
                    return (json.loads(payload), score) if score >= settings.faq_threshold else None
            except Exception:
                pass

        if not self.faqs:
            return None
        best = max(self.faqs, key=lambda x: cosine(qv, x["vector"]))
        score = cosine(qv, best["vector"])
        return (best, score) if score >= settings.faq_threshold else None

    async def add_doc(self, item: dict) -> None:
        await self.add_docs([item])

    async def add_docs(self, items: list[dict]) -> None:
        if not items:
            return
        vectors = embed_many([it["text"] for it in items])
        for item, vec in zip(items, vectors):
            record = {**item, "vector": vec}
            self.docs = [
                d for d in self.docs if d.get("chunk_id") != record.get("chunk_id")
            ]
            self.docs.append(record)
            if self.redis_available and self.redis:
                mapping = {
                    "text": record["text"],
                    "embedding": struct.pack(f"<{len(vec)}f", *vec),
                    **{k: str(record.get(k, "")) for k in DOC_FIELDS},
                }
                await self.redis.hset(self._key("doc:", record), mapping=mapping)

    async def search_docs(
        self,
        q: str,
        user: dict,
        category: str | None = None,
        top_k: int | None = None,
    ) -> list[tuple[float, dict]]:
        qv = embed(q)
        k = top_k or settings.retrieval_top_k
        if self.redis_available and self.redis:
            try:
                auth_filter = _build_redis_auth_filter(user, category=category)
                rows = await self.redis.execute_command(
                    "FT.SEARCH",
                    "doc_idx",
                    f"{auth_filter}=>[KNN {k} @embedding $vec AS score]",
                    "PARAMS",
                    "2",
                    "vec",
                    struct.pack(f"<{len(qv)}f", *qv),
                    "SORTBY",
                    "score",
                    "ASC",
                    "RETURN",
                    str(len(DOC_FIELDS) + 2),
                    "score",
                    "text",
                    *DOC_FIELDS,
                    "DIALECT",
                    "2",
                )
                out: list[tuple[float, dict]] = []
                for i in range(1, len(rows), 2):
                    fields = rows[i + 1]
                    get = lambda k: fields.get(k.encode(), b"").decode()
                    d = {k: get(k) for k in (*DOC_FIELDS, "text")}
                    d["page_number"] = int(d["page_number"] or 1)
                    score = 1.0 - float(get("score") or 1)
                    if score >= settings.retrieval_min_score and is_authorized(d, user):
                        out.append((score, d))
                return out
            except Exception:
                pass

        allowed = [
            d
            for d in self.docs
            if is_authorized(d, user)
            and (category is None or d.get("category") == category)
        ]
        scored = sorted(
            ((cosine(qv, d["vector"]), d) for d in allowed),
            reverse=True,
            key=lambda x: x[0],
        )[:k]
        return [
            (s, d)
            for s, d in scored
            if s >= settings.retrieval_min_score and is_authorized(d, user)
        ]

    async def list_documents(self, user: dict) -> list[dict]:
        if self.redis_available and self.redis:
            try:
                auth_filter = _build_redis_auth_filter(user)
                rows = await self.redis.execute_command(
                    "FT.SEARCH",
                    "doc_idx",
                    auth_filter,
                    "LIMIT",
                    "0",
                    "500",
                    "RETURN",
                    str(len(DOC_FIELDS)),
                    *DOC_FIELDS,
                    "DIALECT",
                    "2",
                )
                out = []
                for i in range(1, len(rows), 2):
                    fields = rows[i + 1]
                    get = lambda k: fields.get(k.encode(), b"").decode()
                    d = {k: get(k) for k in DOC_FIELDS}
                    d["page_number"] = int(d["page_number"] or 1)
                    if is_authorized(d, user):
                        out.append(d)
                return out
            except Exception:
                pass

        return [
            {k: v for k, v in d.items() if k not in ("vector", "text")}
            for d in self.docs
            if is_authorized(d, user)
        ]

    async def _delete_redis_prefix(self, pattern: str) -> None:
        if not (self.redis_available and self.redis):
            return
        try:
            cursor = 0
            while True:
                cursor, keys = await self.redis.scan(cursor=cursor, match=pattern, count=200)
                if keys:
                    await self.redis.delete(*keys)
                if cursor == 0:
                    break
        except Exception:
            pass

    async def delete_document(self, document_id: str) -> None:
        self.docs = [d for d in self.docs if d.get("document_id") != document_id]
        await self._delete_redis_prefix(f"doc:{document_id}:*")

    async def invalidate(self, document_id: str) -> None:
        self.faqs = [f for f in self.faqs if f.get("document_id") != document_id]
        await self._delete_redis_prefix(f"faq:{document_id}:*")
        await self.delete_document(document_id)


store = Store()
