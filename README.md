# Credora — Cost-Aware Hybrid RAG Banking Assistant

Runnable MVP with a semantic FAQ-first layer, deterministic risk/complexity routing (`CACHE`, `LOW_DIRECT`, `LOW_RAG`, `HIGH_RAG`, `SECURE_WORKFLOW`, `ABSTAIN`), metadata-authorized document retrieval, grounded source references with page numbers, configurable LiteLLM/REST LLM providers, and a React/Vite chat & admin upload UI. Demonstration documents and answers are explicitly **DEMONSTRATION POLICIES**, not actual bank or RBI regulations.

## Setup & Run

1. **Start Redis Stack** (from repo root):
   ```bash
   docker compose up -d redis
   ```
2. **Backend**:
   ```bash
   cd backend
   python -m venv .venv
   # Windows: .venv\Scripts\activate  |  Linux/macOS: source .venv/bin/activate
   pip install -r requirements.txt
   copy .env.example .env   # or cp .env.example .env
   uvicorn app.main:app --reload --port 8000
   ```
3. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. **Open UI**:
   Visit `http://localhost:5173`. Demo tokens:
   - Customer 1: `customer-demo`
   - Customer 2: `customer-2`
   - Staff/Admin: `staff-demo`

## Architecture Highlights

- **Redis Vector Indexes**: Separate `faq_idx` (`faq:` prefix) and `doc_idx` (`doc:` prefix) RediSearch HNSW indexes with 384-dimensional `FLOAT32` cosine vectors. Index creation is idempotent. When Redis Stack is unavailable, the app falls back to an explicitly reported `in_memory_fallback` mode and never claims Redis retrieval succeeded.
- **Embeddings**: Uses `sentence-transformers/all-MiniLM-L6-v2` (384 dimensions) consistently for ingestion and query embedding, with no fake deterministic fallback.
- **PDF Ingestion & Updates**: `POST /api/v1/documents/upload` (staff-only) validates PDF files, extracts text page-by-page via PyMuPDF preserving 1-indexed `page_number`, splits into overlapping chunks (`180` words, `40` overlap), attaches required metadata (`document_id`, `document_name`, `chunk_id`, `page_number`, `category`, `version`, `effective_date`, `access_level`, `tenant_id`, `owner_id`), invalidates prior chunks/cached entries on `document_id` updates, and stores vectors.
- **Authorization**: Pre-retrieval RediSearch metadata filters plus secondary validation enforce `PUBLIC`, `CUSTOMER` (owner-only), and `INTERNAL` (staff-only) access levels.
- **Demonstration PDFs**: Run `python backend/demo_docs/generate_demo_pdfs.py` to generate `Credora_Demo_Account_and_Interest_Policy.pdf` (3 pages) and `Credora_Demo_Loan_Repayment_Policy.pdf` (3 pages).

## Configuration

`REDIS_URL`, `FAQ_THRESHOLD`, `EMBEDDING_MODEL`, `EMBEDDING_DIM`, `LOW_LLM_PROVIDER`, `LOW_LLM_MODEL`, `HIGH_LLM_PROVIDER`, `HIGH_LLM_MODEL`, `RETRIEVAL_TOP_K`, `RETRIEVAL_MIN_SCORE`, `CONFIDENCE_MIN_THRESHOLD`, `MAX_UPLOAD_MB`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `DEMO_TOKENS`, and `CORS_ORIGINS`.

## Test

From repo root:
```bash
python -m pytest backend/tests -v
```
Tests cover route selection, PDF page-by-page extraction, chunking, metadata preservation, `PUBLIC`/`CUSTOMER`/`INTERNAL` & cross-customer access control, version updates & cache invalidation, deletion, `LOW_RAG`/`HIGH_RAG`/`LOW_DIRECT` routing, source citations, missing-evidence abstention, and Redis unavailable reporting. Real Sentence Transformer and Redis Stack integration tests run when the local runtime/Redis Stack are available and skip cleanly otherwise.
