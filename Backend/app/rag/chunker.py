from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

MAX_SECTION_CHARS = 700


@dataclass
class Chunk:
    chunk_id: str
    source_file: str
    section_title: str
    text: str


def _stable_id(source_file: str, section_title: str, index: int) -> str:
    raw = f"{source_file}::{section_title}::{index}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:16]


def _sub_chunk(text: str, max_chars: int = MAX_SECTION_CHARS) -> List[str]:
    if len(text) <= max_chars:
        return [text]
    parts: List[str] = []
    current = ""
    for paragraph in text.split("\n\n"):
        if not current:
            current = paragraph
        elif len(current) + len(paragraph) + 2 <= max_chars:
            current += "\n\n" + paragraph
        else:
            parts.append(current)
            current = paragraph
    if current:
        parts.append(current)
    return parts


def chunk_markdown_files(knowledge_dir: str) -> List[Chunk]:
    """Split every *.md in knowledge_dir by ## headings, sub-chunking large sections."""
    chunks: List[Chunk] = []
    md_files = sorted(Path(knowledge_dir).glob("*.md"))

    heading_re = re.compile(r"^(#{2,6})\s+(.+)$", re.MULTILINE)

    for md_file in md_files:
        source_file = md_file.name
        text = md_file.read_text(encoding="utf-8")

        # Split into ##-headed sections
        lines = text.split("\n")
        sections: List[tuple[str, List[str]]] = []  # (title, body_lines)
        current_title: Optional[str] = None
        current_body: List[str] = []

        for line in lines:
            m = heading_re.match(line)
            if m:
                if current_title is not None:
                    sections.append((current_title, current_body))
                current_title = m.group(2).strip()
                current_body = [line]
            else:
                if current_title is not None:
                    current_body.append(line)
                # ignore content before first heading
        if current_title is not None:
            sections.append((current_title, current_body))

        # If no ## headings found, treat whole file as one section
        if not sections:
            sections.append(("Overview", text.split("\n")))

        for section_idx, (title, body_lines) in enumerate(sections):
            body_text = "\n".join(body_lines).strip()
            if not body_text:
                continue
            sub_chunks = _sub_chunk(body_text, MAX_SECTION_CHARS)
            for sub_idx, sub_text in enumerate(sub_chunks):
                chunk_id = _stable_id(source_file, title, section_idx * 100 + sub_idx)
                chunks.append(
                    Chunk(
                        chunk_id=chunk_id,
                        source_file=source_file,
                        section_title=title,
                        text=sub_text,
                    )
                )

    return chunks