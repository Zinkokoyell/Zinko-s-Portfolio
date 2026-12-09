# AI Twin — Hybrid RAG Architecture

## Overview
This portfolio is backed by a Python FastAPI Hybrid RAG AI Twin that answers questions about Zin Ko Ko Yell's engineering portfolio using a local Markdown knowledge base.

## Pipeline
1. **Ingestion** — Markdown files under `Backend/knowledge/*.md` are loaded at startup.
2. **Chunking** — Heading-aware Markdown chunker splits on `##` sections (sub-chunks sections over ~700 characters), retaining `source_file`, `section_title`, and `chunk_id`.
3. **Embeddings** — Google Gemini `text-embedding-004` vectors, cached on disk (SHA-256 of `model_name + chunk_text`) at `Backend/.cache/embeddings.json`. Falls back to `bm25_only` mode when `GEMINI_API_KEY` is unset.
4. **Hybrid Retrieval** — Pure-Python BM25 (`k1=1.5, b=0.75`) lexical search + cosine similarity over embeddings, merged via Reciprocal Rank Fusion (`k=60`) into Top-3 deduplicated chunks with normalized confidence scores and `retrieval_ms` timing.
5. **Generation** — Prompt-injection guardrail + strict grounded system prompt; async SSE stream emitting `meta` (citations + telemetry) → `token`* → `done`/`error`.

## SSE Event Stream (`POST /api/chat`)
Frames (`data: <json>\n\n`):
1. `{"type":"meta","citations":[...],"telemetry":{"retrieval_ms":...,"mode":"hybrid_rrf","chunks_searched":N,"chunks_selected":3}}`
2. `{"type":"token","text":"..."}` (incremental)
3. `{"type":"done","telemetry":{"retrieval_ms":...,"generation_ms":...,"total_ms":...,"model":"..."}}`
4. `{"type":"error","message":"..."}` on failure

## Guardrails
- Answer ONLY using retrieved knowledge-base context.
- State explicitly when a detail marked `[USER_DATA_REQUIRED]` has not been added yet.
- Politely decline off-topic or prompt-injection attempts outside Zin Ko's engineering portfolio scope.

## Endpoints
- `GET /api/health` — index status
- `POST /api/reindex` — reload knowledge base
- `POST /api/chat` — SSE streaming chat