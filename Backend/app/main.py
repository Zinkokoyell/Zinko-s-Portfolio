from __future__ import annotations

import json
import logging
import os
import tempfile
import threading
import time
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from app.config import settings
from app.models.schemas import ChatRequest, HealthResponse
from app.rag.chunker import chunk_markdown_files
from app.rag.generator import Generator
from app.rag.retriever import Retriever
from app.rag.vector_store import VectorStore

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("backend")

IS_VERCEL = bool(os.environ.get("VERCEL"))
BACKEND_DIR = Path(__file__).resolve().parent.parent
KNOWLEDGE_DIR = str(BACKEND_DIR / "knowledge")


def _resolve_cache_path(backend_dir: Path) -> str:
    if IS_VERCEL or not os.access(backend_dir, os.W_OK):
        return str(Path(tempfile.gettempdir()) / "portfolio_rag_cache" / "embeddings.json")
    return str(backend_dir / ".cache" / "embeddings.json")


CACHE_PATH = _resolve_cache_path(BACKEND_DIR)

# Module-level singletons populated at startup (local) or lazily on first chat (serverless)
vector_store: VectorStore | None = None
retriever: Retriever | None = None
generator: Generator | None = None
indexed_chunks: list = []
startup_time = 0.0
_index_lock = threading.Lock()


def _build_index():
    global vector_store, retriever, generator, indexed_chunks, startup_time
    t0 = time.perf_counter()
    chunks = chunk_markdown_files(KNOWLEDGE_DIR)
    vector_store = VectorStore(
        api_key=settings.GEMINI_API_KEY,
        embed_model=settings.GEMINI_EMBED_MODEL,
        cache_path=CACHE_PATH,
    )
    vector_store.embed_chunks(chunks)
    retriever = Retriever(chunks=chunks, vector_store=vector_store)
    generator = Generator(settings=settings, retriever=retriever, vector_store=vector_store)
    indexed_chunks = chunks
    startup_time = (time.perf_counter() - t0) * 1000.0
    logger.info("Indexed %d chunks in %.2f ms (mode=%s)", len(chunks), startup_time, vector_store.mode)


def _ensure_index():
    if retriever is not None and generator is not None:
        return
    with _index_lock:
        if retriever is None or generator is None:
            _build_index()


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not IS_VERCEL:
        _ensure_index()
    yield


app = FastAPI(title="Portfolio AI Twin — Hybrid RAG", lifespan=lifespan)

_default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8443",
    "http://127.0.0.1:8443",
]
_env_origins = [
    o.strip()
    for raw in (settings.CORS_ORIGINS, os.getenv("ALLOWED_ORIGINS", ""))
    for o in raw.split(",")
    if o.strip()
]
_allowed_origins = list(dict.fromkeys([*_default_origins, *_env_origins]))

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def root_health():
    return {"status": "ok"}


@app.get("/api/health", response_model=HealthResponse)
def health():
    mode = (
        vector_store.mode
        if vector_store
        else ("hybrid" if settings.GEMINI_API_KEY else "bm25_only")
    )
    return HealthResponse(
        status="ok",
        indexed_chunks=len(indexed_chunks),
        embedding_mode=mode,
        chat_model=settings.GEMINI_CHAT_MODEL,
    )


@app.post("/api/reindex")
def reindex():
    _build_index()
    return {
        "status": "reindexed",
        "indexed_chunks": len(indexed_chunks),
        "embedding_mode": vector_store.mode if vector_store else "bm25_only",
    }


@app.post("/api/chat")
async def chat(request: ChatRequest):
    _ensure_index()

    async def event_stream():
        if retriever is None or generator is None:
            yield 'data: {"type":"error","message":"RAG index not ready"}\n\n'
            return
        async for event in generator.stream_chat(request.message, request.history):
            yield f"data: {json.dumps(event)}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")