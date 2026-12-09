# Backend — Portfolio AI Twin (Hybrid RAG)

Standalone FastAPI + Google Gemini Hybrid RAG backend for Zin Ko Ko Yell's portfolio.

## Setup
```bash
cd Backend
python -m venv .venv
# Windows: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and set your GEMINI_API_KEY
```

## Run
```bash
uvicorn app.main:app --reload --port 8000
```

## Endpoints
- `GET /api/health` — index status & models
- `POST /api/reindex` — reload `knowledge/*.md`
- `POST /api/chat` — SSE streaming chat (`text/event-stream`)

## SSE chat protocol
Emits `data: <json>\n\n` frames: `meta` (citations + telemetry) → `token`* (streamed text) → `done` (final telemetry) or `error`.

## Embedding cache
Disk cache at `Backend/.cache/embeddings.json` keyed by SHA-256(`model_name + chunk_text`). Repeated startups make zero redundant embedding API calls. Falls back to `bm25_only` mode if `GEMINI_API_KEY` is unset.