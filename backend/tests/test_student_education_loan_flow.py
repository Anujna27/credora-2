import math
import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parents[1]))

from app.core.config import settings
from app.db import init_db
from app.decision_engine import decide
from app.main import app
from app.services.official_sources import OFFICIAL_SOURCES
from app.stores import store


def _edu_keyword_vec(text: str) -> list[float]:
    """Deterministic test-only embedding vector covering education loans and general banking."""
    t = text.lower()
    keywords = [
        "education", "student", "loan", "scholar", "vidya", "saraswati", "udaan", "gyan",
        "sbi", "canara", "baroda", "pnb", "punjab", "abroad", "india", "collateral",
        "interest", "rate", "rllr", "jansamarth", "scheme", "eligibility",
        "rbi", "neft", "rtgs", "ombudsman", "grievance", "complaint",
        "quantum", "mars", "colony",
    ]
    vec = [0.0] * settings.embedding_dim
    for i, kw in enumerate(keywords):
        if kw in t:
            vec[i] = 1.0
    if sum(vec) == 0.0:
        vec[len(keywords) + (abs(hash(t)) % 50)] = 1.0
    norm = math.sqrt(sum(x * x for x in vec)) or 1.0
    return [x / norm for x in vec]


@pytest.fixture
def isolated_env(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "sqlite_db_path", str(tmp_path / "test_edu.db"))
    monkeypatch.setattr(settings, "document_storage_path", str(tmp_path / "docs"))
    init_db()
    store.redis = None
    store.redis_available = False
    store.llama_index_ready = False
    store.faqs = []
    store.docs = []
    monkeypatch.setattr("app.stores.embed", _edu_keyword_vec)
    monkeypatch.setattr(
        "app.stores.embed_many", lambda texts: [_edu_keyword_vec(t) for t in texts]
    )
    return store


@pytest.mark.parametrize(
    "query,expected_route,expected_intent",
    [
        ("I'm a student.", "CONVERSATIONAL", "student_context"),
        ("im a student", "CONVERSATIONAL", "student_context"),
        ("I'm studying engineering", "CONVERSATIONAL", "student_context"),
        ("I'm planning to study abroad", "CONVERSATIONAL", "student_context"),
        ("Which is the best education loan for me?", "HIGH_RAG", "policy_comparison"),
        ("which id the best education loan forme", "HIGH_RAG", "policy_comparison"),
        ("Which is the best education loan for my course?", "HIGH_RAG", "policy_comparison"),
        ("Why was my loan rejected?", "SECURE_WORKFLOW", "account_specific_or_sensitive"),
        ("What is my account balance?", "SECURE_WORKFLOW", "account_specific_or_sensitive"),
        ("What is the weather?", "ABSTAIN", "unsupported"),
        ("What is NEFT?", "LOW_DIRECT", "general_education"),
        ("What are SBI education loan policies?", "LOW_RAG", "institutional_policy"),
    ],
)
def test_student_and_safeguard_routing(query, expected_route, expected_intent):
    decision = decide(query)
    assert decision.route == expected_route
    assert decision.intent == expected_intent


@pytest.mark.anyio
async def test_complete_student_education_loan_conversation(isolated_env):
    await store.add_docs(OFFICIAL_SOURCES)
    client = TestClient(app)
    headers = {"Authorization": "Bearer customer-demo"}

    captured_prompts: list[tuple[str, str]] = []

    async def fake_generate(prompt: str, route: str, system_prompt: str | None = None):
        captured_prompts.append((route, prompt))
        if "Customer Question: What is NEFT?" in prompt or prompt.strip() == "What is NEFT?":
            return ("NEFT is an electronic interbank payment system settled in half-hourly batches.", "mock-low")
        if "quantum mars" in prompt.lower():
            return ("INSUFFICIENT_EVIDENCE: Not covered in indexed banking sources.", "mock-low")
        if "Sources cited in earlier recommendation:" in prompt or "List the exact verified sources" in prompt:
            return (
                "Verified sources:\n"
                "- SBI Education Loan Schemes (SBI_EDU_LOAN_2026, p. 1, effective 2026-10-01, https://sbi.bank.in/)\n"
                "- Canara Bank Education Loan (CANARA_EDU_LOAN_2026, p. 1, effective 2026-10-01, https://canarabank.com/)\n"
                "- Bank of Baroda Education Loan (BOB_EDU_LOAN_2026, p. 1, effective 2026-10-01, https://bankofbaroda.bank.in/)\n"
                "- PNB Education Loan (PNB_EDU_LOAN_2026, p. 1, effective 2026-10-01, https://www.pnbindia.in/)\n"
                "- JanSamarth (JANSAMARTH_CREDIT_SCHEMES_2026, p. 1, effective 2026-04-01, https://www.jansamarth.in/)",
                "mock-high",
            )
        if "RBI" in prompt and "Ombudsman" in prompt:
            return (
                "Under the RBI Integrated Ombudsman Scheme [RBI_NEFT_OMBUDSMAN_2026, p. 1], "
                "complaints unresolved after 30 days may be escalated to the RBI Ombudsman.",
                "mock-low",
            )
        return (
            "Verified Facts: Based on indexed documents from SBI, Canara Bank, Bank of Baroda, PNB, and JanSamarth, "
            "no single bank is universally best; Baroda Scholar and PNB Udaan cover abroad studies. "
            "Could not be verified: exact processing fees for Bank of Baroda/PNB and abroad collateral thresholds for SBI/PNB. "
            "General Guidance: confirm university tier classification with the bank.",
            "mock-high",
        )

    with patch("app.services.query_service.generate", new=AsyncMock(side_effect=fake_generate)):
        # 1. Greeting
        r1 = client.post("/api/v1/chat", headers=headers, json={"query": "Hi"})
        assert r1.status_code == 200
        b1 = r1.json()
        sid = b1["session_id"]
        assert b1["route"] == "CONVERSATIONAL"
        assert b1["status"] == "conversational"

        # 2. Student context statement
        r2 = client.post("/api/v1/chat", headers=headers, json={"query": "I'm a student.", "session_id": sid})
        b2 = r2.json()
        assert b2["route"] == "CONVERSATIONAL"
        assert b2["status"] == "conversational"
        assert "india or abroad" in b2["answer"].lower()

        # 3. Ask for best education loan -> progressive clarification Q1 (India vs abroad)
        # Note: assistant message in turn 2 contained "India or abroad", must NOT leak into user profile!
        r3 = client.post(
            "/api/v1/chat",
            headers=headers,
            json={"query": "Which is the best education loan for me?", "session_id": sid},
        )
        b3 = r3.json()
        assert b3["route"] == "HIGH_RAG"
        assert b3["status"] == "clarification_needed"
        assert b3["confidence"] == 0.0
        assert "india" in b3["answer"].lower() and "abroad" in b3["answer"].lower()
        assert "collateral" not in b3["answer"].lower()
        assert "loan amount" not in b3["answer"].lower()

        # 4. Answer Q1 -> Q2 (course and institution)
        r4 = client.post("/api/v1/chat", headers=headers, json={"query": "Abroad", "session_id": sid})
        b4 = r4.json()
        assert b4["status"] == "clarification_needed"
        assert b4["confidence"] == 0.0
        assert "course" in b4["answer"].lower() and "institution" in b4["answer"].lower()
        assert "collateral" not in b4["answer"].lower()

        # 5. Answer Q2 -> Q3 (approximate loan amount)
        r5 = client.post(
            "/api/v1/chat",
            headers=headers,
            json={"query": "MS in Computer Science at University of Texas", "session_id": sid},
        )
        b5 = r5.json()
        assert b5["status"] == "clarification_needed"
        assert b5["confidence"] == 0.0
        assert "loan amount" in b5["answer"].lower()
        assert "collateral" not in b5["answer"].lower()

        # 6. Answer Q3 -> Q4 (collateral availability)
        r6 = client.post("/api/v1/chat", headers=headers, json={"query": "35 lakhs", "session_id": sid})
        b6 = r6.json()
        assert b6["status"] == "clarification_needed"
        assert b6["confidence"] == 0.0
        assert "collateral" in b6["answer"].lower()

        # 7. Answer Q4 -> intelligent grounded recommendation
        r7 = client.post("/api/v1/chat", headers=headers, json={"query": "No collateral", "session_id": sid})
        b7 = r7.json()
        assert b7["route"] == "HIGH_RAG"
        assert b7["status"] == "success"
        assert b7["confidence"] >= settings.confidence_min_threshold
        institutions_7 = {s["institution"] for s in b7["sources"]}
        assert {"SBI", "Canara Bank", "Bank of Baroda", "Punjab National Bank"}.issubset(institutions_7)
        assert "JanSamarth" in institutions_7
        assert all(s["source_url"] and s["effective_date"] and s["page_number"] == 1 for s in b7["sources"])
        rec_prompt = captured_prompts[-1][1]
        assert "Study location: abroad" in rec_prompt
        assert "MS in Computer Science at University of Texas" in rec_prompt
        assert "35 lakhs" in rec_prompt
        assert "no collateral" in rec_prompt

        # 8. Request comparison of available banks
        r8 = client.post(
            "/api/v1/chat",
            headers=headers,
            json={"query": "Compare available banks for my education loan.", "session_id": sid},
        )
        b8 = r8.json()
        assert b8["route"] == "HIGH_RAG"
        assert b8["status"] == "success"
        institutions_8 = {s["institution"] for s in b8["sources"]}
        assert {"SBI", "Canara Bank", "Bank of Baroda", "Punjab National Bank"}.issubset(institutions_8)

        # 9. Ask for sources behind the recommendation
        r9 = client.post(
            "/api/v1/chat",
            headers=headers,
            json={"query": "What are the sources behind your recommendation?", "session_id": sid},
        )
        b9 = r9.json()
        assert b9["status"] == "success"
        institutions_9 = {s["institution"] for s in b9["sources"]}
        assert {"SBI", "Canara Bank", "Bank of Baroda", "Punjab National Bank"}.issubset(institutions_9)
        src_prompt = captured_prompts[-1][1]
        assert "Sources cited in earlier recommendation:" in src_prompt

        # 10. Unrelated banking questions & safeguards remain intact
        r_neft = client.post("/api/v1/chat", headers=headers, json={"query": "What is NEFT?", "session_id": sid})
        assert r_neft.json()["route"] == "LOW_DIRECT"
        assert r_neft.json()["status"] == "success"

        r_rbi = client.post(
            "/api/v1/chat",
            headers=headers,
            json={"query": "What is the RBI Integrated Ombudsman Scheme?"},
        )
        b_rbi = r_rbi.json()
        assert b_rbi["route"] == "LOW_RAG"
        assert b_rbi["status"] == "success"
        assert any(s["document_id"] == "RBI_NEFT_OMBUDSMAN_2026" for s in b_rbi["sources"])

        r_sec = client.post(
            "/api/v1/chat",
            headers=headers,
            json={"query": "Why was my loan rejected?", "session_id": sid},
        )
        assert r_sec.json()["route"] == "SECURE_WORKFLOW"
        assert r_sec.json()["status"] == "handoff"

        r_weather = client.post(
            "/api/v1/chat",
            headers=headers,
            json={"query": "What is the weather?", "session_id": sid},
        )
        assert r_weather.json()["route"] == "ABSTAIN"
        assert r_weather.json()["status"] == "abstained"

        r_mars = client.post(
            "/api/v1/chat",
            headers=headers,
            json={"query": "What is our quantum mars colony policy?"},
        )
        assert r_mars.json()["status"] == "abstained"
        assert r_mars.json()["sources"] == []


@pytest.mark.anyio
async def test_pre_stated_abroad_context_skips_redundant_location_question(isolated_env):
    await store.add_docs(OFFICIAL_SOURCES)
    client = TestClient(app)
    headers = {"Authorization": "Bearer customer-demo"}

    r1 = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"query": "I'm planning to study abroad"},
    )
    b1 = r1.json()
    sid = b1["session_id"]
    assert b1["route"] == "CONVERSATIONAL"
    assert "study abroad" in b1["answer"].lower()

    r2 = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"query": "Which is the best education loan for me?", "session_id": sid},
    )
    b2 = r2.json()
    assert b2["status"] == "clarification_needed"
    assert "course and institution" in b2["answer"].lower()


@pytest.mark.anyio
async def test_course_only_reply_does_not_loop_clarification(isolated_env):
    await store.add_docs(OFFICIAL_SOURCES)
    client = TestClient(app)
    headers = {"Authorization": "Bearer customer-demo"}

    r1 = client.post(
        "/api/v1/chat",
        headers=headers,
        json={"query": "Which is the best education loan for me?"},
    )
    sid = r1.json()["session_id"]
    assert r1.json()["status"] == "clarification_needed"

    r2 = client.post("/api/v1/chat", headers=headers, json={"query": "India", "session_id": sid})
    assert r2.json()["status"] == "clarification_needed"
    assert "course and institution" in r2.json()["answer"].lower()

    r3 = client.post("/api/v1/chat", headers=headers, json={"query": "Engineering", "session_id": sid})
    assert r3.json()["status"] == "clarification_needed"
    assert "loan amount" in r3.json()["answer"].lower()

    r4 = client.post("/api/v1/chat", headers=headers, json={"query": "10 lakhs", "session_id": sid})
    assert r4.json()["status"] == "clarification_needed"
    assert "collateral" in r4.json()["answer"].lower()

