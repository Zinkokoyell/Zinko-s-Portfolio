from typing import List, Optional
from pydantic import BaseModel, Field, constr


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: constr(min_length=1, max_length=1000)
    history: List[ChatMessage] = Field(default_factory=list)


class CitationItem(BaseModel):
    id: str
    source: str
    section: str
    score: float
    excerpt: str


class TelemetryMetrics(BaseModel):
    retrieval_ms: float
    generation_ms: Optional[float] = None
    total_ms: Optional[float] = None
    mode: Optional[str] = None
    chunks_searched: Optional[int] = None
    chunks_selected: Optional[int] = None
    model: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    indexed_chunks: int
    embedding_mode: str
    chat_model: str