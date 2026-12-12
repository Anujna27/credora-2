import hashlib
import hmac
import json
import os
import sqlite3
import time
from pathlib import Path
from uuid import uuid4

from .core.config import settings


def _db_path() -> Path:
    p = Path(settings.sqlite_db_path)
    p.parent.mkdir(parents=True, exist_ok=True)
    return p


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(_db_path(), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def hash_password(password: str, salt: bytes | None = None) -> str:
    s = salt or os.urandom(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), s, 100_000)
    return f"{s.hex()}:{dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_hex, dk_hex = stored.split(":", 1)
        expected = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), 100_000
        ).hex()
        return hmac.compare_digest(expected, dk_hex)
    except Exception:
        return False


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('customer', 'staff')),
                tenant_id TEXT NOT NULL DEFAULT 'demo-bank',
                created_at REAL NOT NULL
            );
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                created_at REAL NOT NULL,
                updated_at REAL NOT NULL
            );
            CREATE TABLE IF NOT EXISTS messages (
                id TEXT PRIMARY KEY,
                conversation_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
                content TEXT NOT NULL,
                route TEXT,
                cached INTEGER DEFAULT 0,
                confidence REAL DEFAULT 0.0,
                status TEXT DEFAULT 'success',
                sources_json TEXT DEFAULT '[]',
                created_at REAL NOT NULL
            );
            CREATE TABLE IF NOT EXISTS source_audit (
                id TEXT PRIMARY KEY,
                document_id TEXT NOT NULL,
                institution TEXT,
                source_url TEXT,
                version TEXT,
                content_hash TEXT,
                status TEXT NOT NULL,
                checked_at REAL NOT NULL,
                details TEXT
            );
            CREATE TABLE IF NOT EXISTS finance_state (
                user_id TEXT PRIMARY KEY,
                data_json TEXT NOT NULL,
                updated_at REAL NOT NULL
            );
            """
        )
        # Seed demo users idempotently
        demo_accounts = [
            ("demo-customer", "customer@credora.demo", "Demo Customer", "customer123", "customer"),
            ("customer-2", "customer2@credora.demo", "Second Customer", "customer123", "customer"),
            ("demo-staff", "staff@credora.demo", "Demo Staff", "staff123", "staff"),
        ]
        now = time.time()
        for uid, email, name, pw, role in demo_accounts:
            row = conn.execute("SELECT id FROM users WHERE id = ?", (uid,)).fetchone()
            if not row:
                conn.execute(
                    "INSERT INTO users (id, email, name, password_hash, role, tenant_id, created_at) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (uid, email, name, hash_password(pw), role, "demo-bank", now),
                )


# --- User helpers ---
def create_customer(email: str, name: str, password: str) -> dict:
    uid = f"user_{uuid4().hex[:10]}"
    now = time.time()
    with get_conn() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email.lower(),)).fetchone()
        if existing:
            raise ValueError("Email is already registered")
        conn.execute(
            "INSERT INTO users (id, email, name, password_hash, role, tenant_id, created_at) "
            "VALUES (?, ?, ?, ?, 'customer', 'demo-bank', ?)",
            (uid, email.lower(), name.strip(), hash_password(password), now),
        )
    return {"id": uid, "email": email.lower(), "name": name.strip(), "role": "customer", "tenant_id": "demo-bank"}


def authenticate_user(email: str, password: str) -> dict | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, email, name, password_hash, role, tenant_id FROM users WHERE email = ?",
            (email.lower(),),
        ).fetchone()
    if not row or not verify_password(password, row["password_hash"]):
        return None
    return {
        "id": row["id"],
        "email": row["email"],
        "name": row["name"],
        "role": row["role"],
        "tenant_id": row["tenant_id"],
    }


# --- Conversation & Message helpers ---
def ensure_conversation(user_id: str, session_id: str, title: str) -> str:
    now = time.time()
    cid = session_id if session_id and session_id != "default" else f"conv_{uuid4().hex[:10]}"
    with get_conn() as conn:
        row = conn.execute("SELECT id, user_id FROM conversations WHERE id = ?", (cid,)).fetchone()
        if row:
            if row["user_id"] != user_id:
                raise PermissionError("Conversation belongs to another user")
            conn.execute("UPDATE conversations SET updated_at = ? WHERE id = ?", (now, cid))
        else:
            short_title = (title.strip()[:60] + "…") if len(title.strip()) > 60 else title.strip()
            conn.execute(
                "INSERT INTO conversations (id, user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
                (cid, user_id, short_title or "New conversation", now, now),
            )
    return cid


def save_message(
    conversation_id: str,
    user_id: str,
    role: str,
    content: str,
    route: str | None = None,
    cached: bool = False,
    confidence: float = 0.0,
    status: str = "success",
    sources: list[dict] | None = None,
) -> None:
    now = time.time()
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO messages (id, conversation_id, user_id, role, content, route, cached, confidence, status, sources_json, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                f"msg_{uuid4().hex[:12]}",
                conversation_id,
                user_id,
                role,
                content,
                route,
                1 if cached else 0,
                confidence,
                status,
                json.dumps(sources or []),
                now,
            ),
        )
        conn.execute("UPDATE conversations SET updated_at = ? WHERE id = ?", (now, conversation_id))


def list_conversations(user_id: str) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, title, created_at, updated_at FROM conversations WHERE user_id = ? ORDER BY updated_at DESC",
            (user_id,),
        ).fetchall()
    return [dict(r) for r in rows]


def get_conversation_messages(user_id: str, conversation_id: str) -> list[dict]:
    with get_conn() as conn:
        conv = conn.execute(
            "SELECT id, user_id FROM conversations WHERE id = ?",
            (conversation_id,),
        ).fetchone()
        if not conv:
            return []
        if conv["user_id"] != user_id:
            raise PermissionError("Conversation belongs to another user")
        rows = conn.execute(
            "SELECT id, role, content, route, cached, confidence, status, sources_json, created_at "
            "FROM messages WHERE conversation_id = ? AND user_id = ? ORDER BY created_at ASC, rowid ASC",
            (conversation_id, user_id),
        ).fetchall()
    out = []
    for r in rows:
        d = dict(r)
        d["cached"] = bool(d["cached"])
        d["sources"] = json.loads(d.pop("sources_json") or "[]")
        out.append(d)
    return out


def delete_conversation(user_id: str, conversation_id: str) -> bool:
    with get_conn() as conn:
        conv = conn.execute(
            "SELECT id, user_id FROM conversations WHERE id = ?",
            (conversation_id,),
        ).fetchone()
        if not conv:
            return False
        if conv["user_id"] != user_id:
            raise PermissionError("Conversation belongs to another user")
        conn.execute("DELETE FROM messages WHERE conversation_id = ?", (conversation_id,))
        conn.execute("DELETE FROM conversations WHERE id = ?", (conversation_id,))
    return True


def record_source_audit(
    document_id: str,
    institution: str,
    source_url: str,
    version: str,
    content_hash: str,
    status: str,
    details: str = "",
) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO source_audit (id, document_id, institution, source_url, version, content_hash, status, checked_at, details) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                f"aud_{uuid4().hex[:10]}",
                document_id,
                institution,
                source_url,
                version,
                content_hash,
                status,
                time.time(),
                details,
            ),
        )


def list_source_audits(limit: int = 20) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT document_id, institution, source_url, version, status, checked_at, details "
            "FROM source_audit ORDER BY checked_at DESC LIMIT ?",
            (limit,),
        ).fetchall()
    return [dict(r) for r in rows]


def get_finance_state(user_id: str) -> dict | None:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT data_json, updated_at FROM finance_state WHERE user_id = ?",
            (user_id,),
        ).fetchone()
    if not row:
        return None
    return {"data": json.loads(row["data_json"]), "updated_at": row["updated_at"]}


def save_finance_state(user_id: str, data: dict) -> float:
    now = time.time()
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO finance_state (user_id, data_json, updated_at) VALUES (?, ?, ?) "
            "ON CONFLICT(user_id) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at",
            (user_id, json.dumps(data), now),
        )
    return now
