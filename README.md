# Credora — Cost-Aware Hybrid RAG Banking Assistant

Credora is a hybrid RAG banking support assistant featuring a semantic FAQ-first cache, deterministic 7-route decision engine (`CACHE`, `CONVERSATIONAL`, `LOW_DIRECT`, `LOW_RAG`, `HIGH_RAG`, `SECURE_WORKFLOW`, `ABSTAIN`), Redis Stack HNSW vector search, Sentence Transformers (`all-MiniLM-L6-v2`) embeddings, PyMuPDF page-level PDF ingestion, metadata-based document authorization (`PUBLIC`, `CUSTOMER`, `INTERNAL`), SQLite-backed JWT authentication and persistent chat history, and a responsive React/Vite frontend.

## How to Run

### 1. Start Redis Stack
From the project root (`D:\credora-2` or `/mnt/d/credora-2`):
```bash
docker compose up -d redis
```

### 2. Start the Backend (Recommended: WSL2 / Linux Python 3.12)
```bash
source ~/credora-venv/bin/activate
cd /mnt/d/credora-2/backend
cp .env.example .env   # Add your GEMINI_API_KEY and GROQ_API_KEY
uvicorn app.main:app --host 0.0.0.0 --reload --port 8000
```
*Note: On Windows with Python 3.12 installed:*
```powershell
cd D:\credora-2\backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3. Start the Frontend
```bash
cd /mnt/d/credora-2/frontend   # or D:\credora-2\frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 4. Demo Accounts
- **Customer 1**: `customer@credora.demo` / `customer123` (or bearer token `customer-demo`)
- **Customer 2**: `customer2@credora.demo` / `customer123` (or bearer token `customer-2`)
- **Staff / Admin**: `staff@credora.demo` / `staff123` (or bearer token `staff-demo`)

### 5. Run Tests & Production Build
```bash
# Backend tests (in WSL2 ~/credora-venv)
source ~/credora-venv/bin/activate
cd /mnt/d/credora-2
python -m pytest backend/tests -v

# Frontend production build
cd frontend
npm run build
```
