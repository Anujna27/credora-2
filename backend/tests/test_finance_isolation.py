import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parents[1]))

from app.core.config import settings
from app.db import init_db
from app.main import app
from app.stores import store


@pytest.fixture
def isolated_db(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "sqlite_db_path", str(tmp_path / "test_finance.db"))
    init_db()
    return tmp_path


def test_finance_unauthenticated_returns_401(isolated_db):
    client = TestClient(app)
    assert client.get("/api/v1/finance/state").status_code == 401
    assert client.put("/api/v1/finance/state", json={"data": {"transactions": []}}).status_code == 401


def test_finance_persistence_and_cross_user_isolation(isolated_db):
    client = TestClient(app)

    r_a = client.post(
        "/api/v1/auth/register",
        json={"email": "fin_a@example.com", "name": "Fin A", "password": "password123"},
    )
    tok_a = r_a.json()["access_token"]

    r_b = client.post(
        "/api/v1/auth/register",
        json={"email": "fin_b@example.com", "name": "Fin B", "password": "password123"},
    )
    tok_b = r_b.json()["access_token"]

    payload_a = {
        "data": {
            "transactions": [{"id": "tx1", "title": "Private Rent A", "amount": 18000, "type": "expense"}],
            "budgets": [{"category": "Housing", "limit": 20000}],
        }
    }
    r_put_a = client.put(
        "/api/v1/finance/state",
        headers={"Authorization": f"Bearer {tok_a}"},
        json=payload_a,
    )
    assert r_put_a.status_code == 200
    assert r_put_a.json()["status"] == "saved"

    # Customer A reads back persisted state
    r_get_a = client.get("/api/v1/finance/state", headers={"Authorization": f"Bearer {tok_a}"})
    assert r_get_a.status_code == 200
    assert r_get_a.json()["data"]["transactions"][0]["title"] == "Private Rent A"

    # Customer B cannot see Customer A's state
    r_get_b = client.get("/api/v1/finance/state", headers={"Authorization": f"Bearer {tok_b}"})
    assert r_get_b.status_code == 200
    assert r_get_b.json()["data"] is None

    # Customer B saving their own state does not overwrite Customer A
    client.put(
        "/api/v1/finance/state",
        headers={"Authorization": f"Bearer {tok_b}"},
        json={"data": {"transactions": [{"id": "tx2", "title": "Coffee B", "amount": 150}]}},
    )
    r_get_a_again = client.get("/api/v1/finance/state", headers={"Authorization": f"Bearer {tok_a}"})
    assert r_get_a_again.json()["data"]["transactions"][0]["title"] == "Private Rent A"

    # Personal finance data is never added to RAG store.docs
    assert not any("Private Rent A" in d.get("text", "") for d in store.docs)
