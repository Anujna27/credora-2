import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parents[1]))

from app.core.config import settings
from app.db import init_db
from app.main import app


@pytest.fixture
def isolated_db(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "sqlite_db_path", str(tmp_path / "test_credora.db"))
    init_db()
    return tmp_path


def test_register_login_and_role_protection(isolated_db):
    client = TestClient(app)

    # Register new customer (even if extra role field is sent, role must remain customer)
    r_reg = client.post(
        "/api/v1/auth/register",
        json={"email": "alice@example.com", "name": "Alice", "password": "password123", "role": "staff"},
    )
    assert r_reg.status_code == 200
    data = r_reg.json()
    assert data["user"]["role"] == "customer"
    token = data["access_token"]

    # /auth/me works with JWT
    r_me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r_me.status_code == 200
    assert r_me.json()["user"]["email"] == "alice@example.com"

    # Customer cannot access staff-only endpoints
    r_ref = client.post("/api/v1/admin/sources/refresh", headers={"Authorization": f"Bearer {token}"})
    assert r_ref.status_code == 403

    # Staff login works
    r_staff = client.post(
        "/api/v1/auth/login",
        json={"email": "staff@credora.demo", "password": "staff123"},
    )
    assert r_staff.status_code == 200
    assert r_staff.json()["user"]["role"] == "staff"


def test_persistent_chat_history_and_cross_user_isolation(isolated_db):
    client = TestClient(app)

    r_a = client.post(
        "/api/v1/auth/register",
        json={"email": "usera@example.com", "name": "User A", "password": "password123"},
    )
    tok_a = r_a.json()["access_token"]

    r_b = client.post(
        "/api/v1/auth/register",
        json={"email": "userb@example.com", "name": "User B", "password": "password123"},
    )
    tok_b = r_b.json()["access_token"]

    # User A sends a conversational message
    r_chat = client.post(
        "/api/v1/chat",
        headers={"Authorization": f"Bearer {tok_a}"},
        json={"query": "hello"},
    )
    assert r_chat.status_code == 200
    sid = r_chat.json()["session_id"]
    assert sid

    # User A retrieves conversation history
    r_hist_a = client.get(
        f"/api/v1/chat/history?session_id={sid}",
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert r_hist_a.status_code == 200
    assert len(r_hist_a.json()["messages"]) == 2

    # User B cannot read or delete User A's conversation
    r_hist_b = client.get(
        f"/api/v1/chat/history?session_id={sid}",
        headers={"Authorization": f"Bearer {tok_b}"},
    )
    assert r_hist_b.status_code == 403

    r_del_b = client.delete(
        f"/api/v1/chat/history/{sid}",
        headers={"Authorization": f"Bearer {tok_b}"},
    )
    assert r_del_b.status_code == 403

    # User A can delete their own conversation
    r_del_a = client.delete(
        f"/api/v1/chat/history/{sid}",
        headers={"Authorization": f"Bearer {tok_a}"},
    )
    assert r_del_a.status_code == 200


def test_source_refresh_preserves_data_on_failure(isolated_db):
    client = TestClient(app)
    with patch("httpx.AsyncClient.get", new=AsyncMock(side_effect=OSError("network down"))):
        r = client.post(
            "/api/v1/admin/sources/refresh",
            headers={"Authorization": "Bearer staff-demo"},
        )
    assert r.status_code == 200
    body = r.json()
    assert body["checked"] >= 1
    assert all(item["status"] == "unavailable" for item in body["results"])


def test_firebase_google_auth_verification_and_role_isolation(isolated_db):
    client = TestClient(app)

    # Invalid/forged token must be rejected with 401
    r_bad = client.post("/api/v1/auth/google", json={"id_token": "forged.jwt.token"})
    assert r_bad.status_code == 401

    # Valid verified Firebase ID token issues customer-only JWT
    with patch(
        "firebase_admin.auth.verify_id_token",
        return_value={"uid": "fb_uid_123", "email": "googleuser@example.com", "name": "Google User"},
    ):
        r_ok = client.post("/api/v1/auth/google", json={"id_token": "valid.firebase.idtoken"})
    assert r_ok.status_code == 200
    data = r_ok.json()
    assert data["user"]["role"] == "customer"
    assert data["user"]["email"] == "googleuser@example.com"

    # Google user cannot access staff-only endpoints
    r_staff = client.post(
        "/api/v1/admin/sources/refresh",
        headers={"Authorization": f"Bearer {data['access_token']}"},
    )
    assert r_staff.status_code == 403
