from __future__ import annotations

import hashlib
import json
import logging
from pathlib import Path
from typing import Dict, List, Optional

import numpy as np

from app.rag.chunker import Chunk

logger = logging.getLogger(__name__)


def _content_hash(model_name: str, text: str) -> str:
    return hashlib.sha256(f"{model_name}::{text}".encode("utf-8")).hexdigest()


class VectorStore:
    """Gemini embedding client with SHA-256 disk cache + graceful fallback."""

    def __init__(self, api_key: str, embed_model: str, cache_path: str):
        self.api_key = api_key
        self.embed_model = embed_model
        self.cache_path = Path(cache_path)
        self.client = None
        self.mode = "bm25_only"
        self._cache: Dict[str, List[float]] = {}
        self._cache_dirty = False

        if self.cache_path.parent:
            try:
                self.cache_path.parent.mkdir(parents=True, exist_ok=True)
            except OSError as exc:
                logger.warning("Could not create cache directory %s: %s", self.cache_path.parent, exc)
        self._load_cache()

        if api_key:
            try:
                from google import genai

                self.client = genai.Client(api_key=api_key)
                self.mode = "hybrid"
                logger.info("VectorStore initialized with Gemini embeddings (%s)", embed_model)
            except Exception as exc:  # pragma: no cover - runtime import guard
                logger.warning("Failed to init Gemini client: %s — falling back to bm25_only", exc)
        else:
            logger.warning("GEMINI_API_KEY unset — running in bm25_only mode (no embeddings)")

    def _load_cache(self) -> None:
        if self.cache_path.exists():
            try:
                self._cache = json.loads(self.cache_path.read_text(encoding="utf-8"))
                logger.info("Loaded %d cached embeddings from %s", len(self._cache), self.cache_path)
            except Exception as exc:  # pragma: no cover
                logger.warning("Could not read embedding cache: %s — starting fresh", exc)
                self._cache = {}

    def _save_cache(self) -> None:
        if not self._cache_dirty:
            return
        try:
            if self.cache_path.parent:
                self.cache_path.parent.mkdir(parents=True, exist_ok=True)
            self.cache_path.write_text(json.dumps(self._cache), encoding="utf-8")
            self._cache_dirty = False
        except OSError as exc:  # pragma: no cover
            logger.warning("Could not persist embedding cache (OSError): %s", exc)
        except Exception as exc:  # pragma: no cover
            logger.warning("Could not persist embedding cache: %s", exc)

    def embed_text(self, text: str) -> Optional[List[float]]:
        if not self.client:
            return None
        key = _content_hash(self.embed_model, text)
        if key in self._cache:
            return self._cache[key]
        try:
            result = self.client.models.embed_content(
                model=self.embed_model,
                contents=text,
            )
            embedding = result.embeddings[0].values
            self._cache[key] = embedding
            self._cache_dirty = True
            self._save_cache()
            return embedding
        except Exception as exc:  # pragma: no cover
            logger.warning("Embedding call failed: %s", exc)
            return None

    def embed_chunks(self, chunks: List[Chunk]) -> None:
        for chunk in chunks:
            key = _content_hash(self.embed_model, chunk.text)
            if key in self._cache:
                continue
            self.embed_text(chunk.text)
        self._save_cache()

    def embedding_for(self, chunk: Chunk) -> Optional[List[float]]:
        key = _content_hash(self.embed_model, chunk.text)
        return self._cache.get(key)

    @staticmethod
    def cosine_similarity(a: List[float], b: List[float]) -> float:
        va = np.array(a, dtype=np.float64)
        vb = np.array(b, dtype=np.float64)
        na = float(np.linalg.norm(va))
        nb = float(np.linalg.norm(vb))
        if na == 0.0 or nb == 0.0:
            return 0.0
        return float(np.dot(va, vb) / (na * nb))