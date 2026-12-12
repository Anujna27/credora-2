import math
import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parents[1]))

from app.core.config import settings
from app.main import app
from app.rag.ingestion import _chunks, ingest_pdf
from app.services.query_service import answer
from app.stores import Store, is_authorized, store
from demo_docs.generate_demo_pdfs import generate_all


def _keyword_vec(text: str) -> list[float]:
    """Deterministic test-only vector for unit-testing routing/auth when _regex DLL is blocked."""
    t = text.lower()
    keywords = [
        "pin", "atm", "debit", "card",
        "neft", "rtgs", "imps", "upi", "transfer",
        "loan", "repayment", "emi", "grace", "prepayment", "foreclosure",
        "savings", "balance", "interest", "deposit", "dormant", "statement",
        "secret", "internal", "staff", "audit",
        "customer-a", "customer-b", "private",
        "quantum", "mars", "unrelated",
    ]
    vec = [0.0] * settings.embedding_dim
    for i, kw in enumerate(keywords):
        if kw in t:
            vec[i] = 1.0
    # Fallback hash bucket so non-empty text has non-zero norm
    if sum(vec) == 0.0:
        vec[len(keywords) + (abs(hash(t)) % 50)] = 1.0
    norm = math.sqrt(sum(x * x for x in vec)) or 1.0
    return [x / norm for x in vec]


@pytest.fixture
def isolated_store(tmp_path, monkeypatch):
    """Reset global store to clean in-memory state for unit tests."""
    monkeypatch.setattr(settings, "document_storage_path", str(tmp_path / "docs"))
    store.redis = None
    store.redis_available = False
    store.llama_index_ready = False
    store.faqs = []
    store.docs = []
    return store


@pytest.fixture
def fake_embeddings(monkeypatch):
    """Patch embed/embed_many ONLY for unit tests that test routing/auth/API logic."""
    monkeypatch.setattr("app.stores.embed", _keyword_vec)
    monkeypatch.setattr(
        "app.stores.embed_many", lambda texts: [_keyword_vec(t) for t in texts]
    )


def test_real_embedding_generation():
    from app.embeddings import cosine, embed

    try:
        v1 = embed("loan repayment EMI grace period")
        v2 = embed("monthly loan installment schedule")
        v3 = embed("chocolate cake baking recipe")
    except RuntimeError as exc:
        pytest.skip(f"Real Sentence Transformer unavailable in this environment: {exc}")

    assert len(v1) == settings.embedding_dim
    assert cosine(v1, v2) > cosine(v1, v3)


@pytest.mark.anyio
async def test_redis_integration_if_available():
    s = Store()
    await s.connect()
    if not s.redis_available:
        pytest.skip("Redis Stack not running on localhost:6379")

    try:
        from app.embeddings import embed
        embed("ping")
    except RuntimeError as exc:
        pytest.skip(f"Real Sentence Transformer unavailable: {exc}")

    doc = {
        "document_id": "REDIS_TEST_DOC",
        "document_name": "Redis_Test.pdf",
        "chunk_id": "REDIS_TEST_DOC_P1_C1",
        "page_number": 1,
        "category": "demonstration",
        "version": "1",
        "effective_date": "2026-01-01",
        "access_level": "PUBLIC",
        "tenant_id": "public",
        "owner_id": "public",
        "text": "Credora demonstration loan grace period is 3 days.",
    }
    await s.add_doc(doc)
    user = {"id": "demo-customer", "role": "customer", "tenant_id": "demo-bank"}
    results = await s.search_docs("loan grace period", user)
    assert any(d["document_id"] == "REDIS_TEST_DOC" for _, d in results)
    await s.delete_document("REDIS_TEST_DOC")
    after = await s.search_docs("loan grace period", user)
    assert not any(d["document_id"] == "REDIS_TEST_DOC" for _, d in after)


def test_chunk_creation():
    words = " ".join(f"word{i}" for i in range(400))
    chunks = _chunks(words, size=180, overlap=40)
    assert len(chunks) >= 3
    assert all(len(c.split()) <= 180 for c in chunks)


@pytest.mark.anyio
async def test_pdf_extraction_page_numbers_and_metadata(isolated_store, fake_embeddings):
    paths = generate_all()
    loan_pdf = next(p for p in paths if "Loan_Repayment" in p.name)
    res = await ingest_pdf(
        content=loan_pdf.read_bytes(),
        filename=loan_pdf.name,
        document_id="DEMO_LOAN_01",
        category="loans",
        access_level="PUBLIC",
        version="1",
        effective_date="2026-01-01",
    )
    assert res["pages"] == 3
    assert res["chunks"] >= 3
    pages_seen = {d["page_number"] for d in isolated_store.docs}
    assert pages_seen == {1, 2, 3}
    required_keys = {
        "document_id", "document_name", "chunk_id", "page_number",
        "category", "version", "effective_date", "access_level",
        "tenant_id", "owner_id", "text",
    }
    for d in isolated_store.docs:
        assert required_keys.issubset(d.keys())


@pytest.mark.anyio
async def test_access_control_public_customer_internal_and_cross_customer(
    isolated_store, fake_embeddings
):
    await isolated_store.add_docs([
        {
            "document_id": "PUB_1",
            "document_name": "Public_Policy.pdf",
            "chunk_id": "PUB_1_P1_C1",
            "page_number": 1,
            "category": "banking",
            "version": "1",
            "effective_date": "2026-01-01",
            "access_level": "PUBLIC",
            "tenant_id": "demo-bank",
            "owner_id": "public",
            "text": "Public savings interest rate is 3.25%.",
        },
        {
            "document_id": "CUST_A",
            "document_name": "CustomerA_Offer.pdf",
            "chunk_id": "CUST_A_P1_C1",
            "page_number": 1,
            "category": "loans",
            "version": "1",
            "effective_date": "2026-01-01",
            "access_level": "CUSTOMER",
            "tenant_id": "demo-bank",
            "owner_id": "demo-customer",
            "text": "Private customer-a loan interest concession approved.",
        },
        {
            "document_id": "CUST_B",
            "document_name": "CustomerB_Offer.pdf",
            "chunk_id": "CUST_B_P1_C1",
            "page_number": 1,
            "category": "loans",
            "version": "1",
            "effective_date": "2026-01-01",
            "access_level": "CUSTOMER",
            "tenant_id": "demo-bank",
            "owner_id": "customer-2",
            "text": "Private customer-b loan interest concession approved.",
        },
        {
            "document_id": "INT_1",
            "document_name": "Internal_Audit.pdf",
            "chunk_id": "INT_1_P1_C1",
            "page_number": 1,
            "category": "audit",
            "version": "1",
            "effective_date": "2026-01-01",
            "access_level": "INTERNAL",
            "tenant_id": "demo-bank",
            "owner_id": "public",
            "text": "Internal staff audit escalation threshold.",
        },
    ])

    cust_a = {"id": "demo-customer", "role": "customer", "tenant_id": "demo-bank"}
    cust_b = {"id": "customer-2", "role": "customer", "tenant_id": "demo-bank"}
    staff = {"id": "demo-staff", "role": "staff", "tenant_id": "demo-bank"}

    # PUBLIC accessible to all
    res_pub = await isolated_store.search_docs("savings interest rate", cust_a)
    assert any(d["document_id"] == "PUB_1" for _, d in res_pub)

    # CUSTOMER accessible only to owner, never cross-customer
    res_ca = await isolated_store.search_docs("private loan interest", cust_a)
    ids_ca = {d["document_id"] for _, d in res_ca}
    assert "CUST_A" in ids_ca
    assert "CUST_B" not in ids_ca

    res_cb = await isolated_store.search_docs("private loan interest", cust_b)
    ids_cb = {d["document_id"] for _, d in res_cb}
    assert "CUST_B" in ids_cb
    assert "CUST_A" not in ids_cb

    # INTERNAL accessible only to staff
    res_int_cust = await isolated_store.search_docs("internal staff audit", cust_a)
    assert not any(d["document_id"] == "INT_1" for _, d in res_int_cust)

    res_int_staff = await isolated_store.search_docs("internal staff audit", staff)
    assert any(d["document_id"] == "INT_1" for _, d in res_int_staff)
    assert is_authorized(isolated_store.docs[3], staff) is True
    assert is_authorized(isolated_store.docs[3], cust_a) is False


@pytest.mark.anyio
async def test_document_version_update_and_deletion(isolated_store, fake_embeddings):
    paths = generate_all()
    acct_pdf = next(p for p in paths if "Account_and_Interest" in p.name)

    await ingest_pdf(
        content=acct_pdf.read_bytes(),
        filename=acct_pdf.name,
        document_id="DOC_ACCT",
        version="1",
    )
    await isolated_store.add_faq({
        "question": "What is the savings balance rule?",
        "answer": "Old v1 answer",
        "source": acct_pdf.name,
        "document_id": "DOC_ACCT",
        "version": "1",
    })
    assert len(isolated_store.faqs) == 1

    # Re-ingest v2 with same document_id -> old chunks & FAQ cache invalidated
    await ingest_pdf(
        content=acct_pdf.read_bytes(),
        filename=acct_pdf.name,
        document_id="DOC_ACCT",
        version="2",
    )
    assert len(isolated_store.faqs) == 0
    assert all(d["version"] == "2" for d in isolated_store.docs)

    # Delete removes all chunks
    await isolated_store.invalidate("DOC_ACCT")
    assert len(isolated_store.docs) == 0


@pytest.mark.anyio
async def test_rag_routing_citations_and_abstention(isolated_store, fake_embeddings):
    paths = generate_all()
    for idx, p in enumerate(paths, start=1):
        await ingest_pdf(
            content=p.read_bytes(),
            filename=p.name,
            document_id=f"DEMO_{idx}",
            category="demonstration",
        )

    user = {"id": "demo-customer", "role": "customer", "tenant_id": "demo-bank"}

    with patch(
        "app.services.query_service.generate",
        new=AsyncMock(return_value=("Grounded answer citing [Credora_Demo_Loan_Repayment_Policy.pdf, p. 2].", "mock-llm")),
    ) as mock_gen:
        # LOW_RAG
        resp_low = await answer("What is the current loan EMI grace period policy?", user)
        assert resp_low.route == "LOW_RAG"
        assert resp_low.status == "success"
        assert len(resp_low.sources) >= 1
        assert resp_low.sources[0].page_number >= 1
        assert resp_low.technical["backend"] == "in_memory_fallback"
        assert mock_gen.called

        # HIGH_RAG
        resp_high = await answer("Compare loan prepayment and foreclosure charges", user)
        assert resp_high.route == "HIGH_RAG"
        assert resp_high.status == "success"
        assert len(resp_high.sources) >= 1

        # LOW_DIRECT
        resp_direct = await answer("What is NEFT?", user)
        assert resp_direct.route == "LOW_DIRECT"
        assert resp_direct.status == "success"

    # Missing evidence / unrelated query abstains
    with patch(
        "app.services.query_service.generate",
        new=AsyncMock(return_value=("INSUFFICIENT_EVIDENCE: Not covered in policy.", "mock-llm")),
    ):
        resp_abstain = await answer("What is our quantum mars colony policy?", user)
        assert resp_abstain.status == "abstained"
        assert resp_abstain.sources == []


def test_api_upload_auth_and_redis_unavailable_reporting(isolated_store, fake_embeddings):
    client = TestClient(app)

    # Health clearly reports in-memory fallback when Redis is not connected
    h = client.get("/api/v1/health")
    assert h.status_code == 200
    assert "in-memory fallback" in h.json()["redis"]
    assert h.json()["backend"] == "in_memory_fallback"

    paths = generate_all()
    acct_pdf = next(p for p in paths if "Account_and_Interest" in p.name)

    # Customer cannot upload
    r_forbidden = client.post(
        "/api/v1/documents/upload",
        headers={"Authorization": "Bearer customer-demo"},
        files={"file": (acct_pdf.name, acct_pdf.read_bytes(), "application/pdf")},
    )
    assert r_forbidden.status_code == 403

    # Staff can upload
    r_ok = client.post(
        "/api/v1/documents/upload",
        headers={"Authorization": "Bearer staff-demo"},
        files={"file": (acct_pdf.name, acct_pdf.read_bytes(), "application/pdf")},
        data={"document_id": "API_DOC_1", "access_level": "PUBLIC", "version": "1"},
    )
    assert r_ok.status_code == 200
    body = r_ok.json()
    assert body["status"] == "processed"
    assert body["pages"] == 3
    assert body["chunks"] >= 3
    assert body["storage_backend"] == "in_memory_fallback"

    # Staff can delete
    r_del = client.delete(
        "/api/v1/documents/API_DOC_1",
        headers={"Authorization": "Bearer staff-demo"},
    )
    assert r_del.status_code == 200
