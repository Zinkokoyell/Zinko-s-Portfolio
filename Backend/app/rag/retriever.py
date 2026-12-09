from __future__ import annotations

import logging
import math
import re
import time
from collections import Counter
from typing import List, Tuple

from app.rag.chunker import Chunk
from app.rag.vector_store import VectorStore

logger = logging.getLogger(__name__)

BM25_K1 = 1.5
BM25_B = 0.75
RRF_K = 60


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[A-Za-z0-9_+\-#\.]+", text.lower())


class BM25:
    def __init__(self, chunks: List[Chunk]):
        self.chunks = chunks
        self.tokenized: List[List[str]] = [_tokenize(c.text) for c in chunks]
        self.n = len(chunks)
        self.doc_freq: Counter = Counter()
        for tokens in self.tokenized:
            self.doc_freq.update(set(tokens))
        self.avgdl = sum(len(t) for t in self.tokenized) / max(self.n, 1)
        self.idf: dict[str, float] = {
            term: math.log((self.n - df + 0.5) / (df + 0.5) + 1.0)
            for term, df in self.doc_freq.items()
        }

    def scores(self, query_tokens: List[str]) -> List[float]:
        results = [0.0] * self.n
        qtf = Counter(query_tokens)
        for term, qf in qtf.items():
            idf = self.idf.get(term)
            if idf is None:
                continue
            for i, tokens in enumerate(self.tokenized):
                tf = tokens.count(term)
                if tf == 0:
                    continue
                denom = tf + BM25_K1 * (1 - BM25_B + BM25_B * len(tokens) / self.avgdl)
                results[i] += idf * (tf * (BM25_K1 + 1)) / denom * qf
        return results


def _rank(items: List[Tuple[str, float]]) -> List[str]:
    """Return chunk_ids sorted by score descending."""
    return [cid for cid, _ in sorted(items, key=lambda x: x[1], reverse=True)]


def _rrf(vector_ranked: List[str], bm25_ranked: List[str], k: int = RRF_K) -> List[str]:
    scores: dict[str, float] = {}
    for rank, cid in enumerate(vector_ranked):
        scores[cid] = scores.get(cid, 0.0) + 1.0 / (k + rank + 1)
    for rank, cid in enumerate(bm25_ranked):
        scores[cid] = scores.get(cid, 0.0) + 1.0 / (k + rank + 1)
    return [cid for cid, _ in sorted(scores.items(), key=lambda x: x[1], reverse=True)]


def _normalize(values: List[float]) -> List[float]:
    if not values:
        return []
    vmin = min(values)
    vmax = max(values)
    span = vmax - vmin
    if span == 0:
        return [1.0 for _ in values]
    return [(v - vmin) / span for v in values]


class Retriever:
    def __init__(self, chunks: List[Chunk], vector_store: VectorStore):
        self.chunks = chunks
        self.by_id = {c.chunk_id: c for c in chunks}
        self.vector_store = vector_store
        self.bm25 = BM25(chunks) if chunks else None

    def retrieve(self, query: str, top_k: int = 3) -> Tuple[List[Chunk], float, str, int, int]:
        start = time.perf_counter()
        chunks_searched = len(self.chunks)
        mode = self.vector_store.mode

        query_tokens = _tokenize(query)

        # Vector ranking
        vector_ranked: List[str] = []
        if self.vector_store.client and self.chunks:
            q_emb = self.vector_store.embed_text(query)
            if q_emb is not None:
                sims: List[Tuple[str, float]] = []
                for chunk in self.chunks:
                    emb = self.vector_store.embedding_for(chunk)
                    if emb is None:
                        continue
                    sims.append((chunk.chunk_id, VectorStore.cosine_similarity(q_emb, emb)))
                vector_ranked = _rank(sims)

        # BM25 ranking
        bm25_ranked: List[str] = []
        if self.bm25 is not None:
            bm_scores = self.bm25.scores(query_tokens)
            bm25_ranked = _rank(list(zip([c.chunk_id for c in self.chunks], bm_scores)))

        # Reciprocal Rank Fusion
        fused = _rrf(vector_ranked, bm25_ranked)
        selected_ids = fused[:top_k]

        # Normalize confidence scores for selected
        selected_chunks = [self.by_id[cid] for cid in selected_ids if cid in self.by_id]
        retrieval_ms = (time.perf_counter() - start) * 1000.0
        chunks_selected = len(selected_chunks)

        return selected_chunks, retrieval_ms, mode, chunks_searched, chunks_selected