from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field

_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    app_name: str = "Credora Banking Assistant"
    redis_url: str = "redis://localhost:6379"
    faq_threshold: float = 0.82
    low_llm_provider: str = "gemini"
    low_llm_model: str = "gemini/gemini-3.5-flash-lite"
    high_llm_provider: str = "groq"
    high_llm_model: str = "groq/openai/gpt-oss-120b"
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    embedding_dim: int = 384
    max_upload_mb: int = 20
    chunk_size_words: int = 180
    chunk_overlap_words: int = 40
    retrieval_top_k: int = 5
    retrieval_min_score: float = 0.25
    confidence_min_threshold: float = 0.45
    document_storage_path: str = "data/documents"
    sqlite_db_path: str = "data/credora.db"
    jwt_secret: str = "credora-hackathon-dev-secret-change-in-prod"
    jwt_expire_hours: int = 24
    gemini_api_key: str | None = None
    groq_api_key: str | None = None
    demo_tokens: str = (
        "customer-demo:customer:demo-customer:demo-bank,"
        "customer-2:customer:customer-2:demo-bank,"
        "staff-demo:staff:demo-staff:demo-bank"
    )
    cors_origins: list[str] = Field(
        default=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:5174",
            "http://127.0.0.1:5174",
            "http://localhost:4173",
            "http://127.0.0.1:4173",
        ]
    )
    model_config = SettingsConfigDict(env_file=str(_ENV_FILE), extra="ignore", env_prefix="")

    def token_users(self) -> dict[str, dict[str, str]]:
        """Parse DEMO_TOKENS entries of shape token:role[:user_id[:tenant_id]]."""
        users: dict[str, dict[str, str]] = {}
        for entry in self.demo_tokens.split(","):
            parts = [p.strip() for p in entry.split(":") if p.strip()]
            if len(parts) < 2:
                continue
            token, role = parts[0], parts[1]
            default_id = "demo-staff" if role == "staff" else "demo-customer"
            user_id = parts[2] if len(parts) >= 3 else default_id
            tenant_id = parts[3] if len(parts) >= 4 else "demo-bank"
            users[token] = {"id": user_id, "role": role, "tenant_id": tenant_id}
        return users

    def token_roles(self) -> dict[str, str]:
        return {tok: info["role"] for tok, info in self.token_users().items()}


settings = Settings()
