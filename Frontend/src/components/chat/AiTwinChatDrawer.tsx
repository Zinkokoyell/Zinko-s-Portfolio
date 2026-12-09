import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { GlassInput, GlassPillButton } from "@/components/ui/LiquidGlassPrimitives";
import { INITIAL_ASSISTANT_MESSAGE } from "@/data/portfolioData";
import { fetchRagHealth, RAG_API_BASE_URL, streamRagChat } from "@/services/ragChatService";
import type {
  ChatMessage,
  QuickQueryItem,
  RagHealthStatus,
  RagHistoryItem,
  RagTelemetry,
} from "@/types/portfolio";

interface AiTwinChatDrawerProps {
  isOpen: boolean;
  input?: string;
  response?: string;
  quickQueries: readonly QuickQueryItem[];
  onClose: () => void;
  onInputChange?: (value: string) => void;
  onSelectQuery?: (label: string) => void;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
}

type HealthCheckState =
  | { status: "checking"; data?: undefined }
  | { status: "waking"; data?: undefined }
  | { status: "online"; data: RagHealthStatus }
  | { status: "offline"; data?: undefined };

function RobotEmblem() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="30"
      viewBox="0 0 32 32"
      width="30"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Top antenna pin */}
      <path
        d="M16 5.2V2.7"
        stroke="rgba(255, 255, 255, 0.85)"
        strokeLinecap="round"
        strokeWidth="1.5"
      />
      <circle cx="16" cy="2.2" fill="#D98A3C" r="1" />

      {/* Rounded dome head */}
      <path
        d="M9 15.4V12.2a7 7 0 0 1 14 0v3.2Z"
        stroke="#F5F5F7"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />

      {/* Cyclops optic lens with warm amber/rust accent */}
      <circle cx="16" cy="11" r="2.75" stroke="#D98A3C" strokeWidth="1.5" />
      <circle cx="16" cy="11" fill="#C85A48" r="1" />

      {/* Segmented neck collar */}
      <rect
        height="2.8"
        rx="0.75"
        stroke="rgba(255, 255, 255, 0.85)"
        strokeWidth="1.5"
        width="6"
        x="13"
        y="15.4"
      />
      <line
        stroke="rgba(255, 255, 255, 0.45)"
        strokeWidth="1.2"
        x1="13.5"
        x2="18.5"
        y1="16.8"
        y2="16.8"
      />

      {/* Cylindrical torso */}
      <rect
        height="11.3"
        rx="2.4"
        stroke="#F5F5F7"
        strokeWidth="1.5"
        width="12"
        x="10"
        y="18.2"
      />

      {/* Warm amber/rust chest stripe & subtle lower band */}
      <line
        stroke="#D98A3C"
        strokeLinecap="round"
        strokeWidth="1.5"
        x1="12"
        x2="20"
        y1="22"
        y2="22"
      />
      <line
        stroke="rgba(255, 255, 255, 0.45)"
        strokeLinecap="round"
        strokeWidth="1.2"
        x1="12"
        x2="20"
        y1="25.6"
        y2="25.6"
      />

      {/* Compact mechanical shoulder caps */}
      <path
        d="M10 19.6H7.8a1.4 1.4 0 0 0-1.4 1.4v2.6a1.4 1.4 0 0 0 1.4 1.4H10"
        stroke="rgba(255, 255, 255, 0.85)"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
      <path
        d="M22 19.6h2.2a1.4 1.4 0 0 1 1.4 1.4v2.6a1.4 1.4 0 0 1-1.4 1.4H22"
        stroke="rgba(255, 255, 255, 0.85)"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function SendArrow() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 20 20" width="16">
      <path
        d="m5 10 5-5 5 5M10 5v10"
        stroke="currentColor"
        strokeLinecap="square"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function StopSquare() {
  return (
    <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 16 16" width="14">
      <rect fill="currentColor" height="8" rx="1.5" width="8" x="4" y="4" />
    </svg>
  );
}

function createMessageId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Strip raw markdown heading hashes (##, ###, etc.) so they never appear in the UI. */
function cleanMarkdown(text: string): string {
  return text.replace(/^#{1,6}\s+/gm, "");
}

/**
 * Zero-dependency editorial Markdown formatter for assistant replies.
 * Parses **bold**, - / * bullets, and | col | col | pipe tables into crisp
 * editorial typography. Raw asterisks and pipes never leak to the screen.
 */
function formatAssistantMarkdown(text: string): ReactNode {
  const lines = text.split("\n");
  const nodes: ReactNode[] = [];
  let i = 0;
  let paragraphBuf: string[] = [];

  const flushParagraph = () => {
    if (paragraphBuf.length === 0) return;
    nodes.push(<p key={nodes.length}>{parseInline(paragraphBuf.join(" "))}</p>);
    paragraphBuf = [];
  };

  while (i < lines.length) {
    const line = lines[i];

    // Pipe table: | col | col |
    if (/^\s*\|/.test(line) && /\|\s*$/.test(line)) {
      flushParagraph();
      const headers = line
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);
      i++;
      // Skip separator row: |---|---|
      if (/^[\s\-:|]+$/.test(lines[i] || "")) i++;
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        rows.push(
          lines[i]
            .split("|")
            .map((c) => c.trim())
            .filter(Boolean),
        );
        i++;
      }
      nodes.push(
        <table className="rag-editorial-table" key={nodes.length}>
          <thead>
            <tr>
              {headers.map((h, idx) => (
                <th key={idx}>{parseInline(h)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx}>{parseInline(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>,
      );
      continue;
    }

    // Bullet list: - item or * item
    if (/^\s*[-*]\s+/.test(line)) {
      flushParagraph();
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      nodes.push(
        <ul className="rag-editorial-list" key={nodes.length}>
          {items.map((item, idx) => (
            <li key={idx}>{parseInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Blank line ends a paragraph
    if (line.trim() === "") {
      flushParagraph();
      i++;
      continue;
    }

    // Accumulate paragraph text
    paragraphBuf.push(line);
    i++;
  }

  flushParagraph();

  if (nodes.length === 0) {
    return <p>{parseInline(text)}</p>;
  }
  return <>{nodes}</>;
}

/**
 * Inline parser for **bold** spans. Everything else is plain text.
 */
function parseInline(text: string): ReactNode {
  const parts = text.split(/\*\*(.+?)\*\*/);
  if (parts.length === 1) return text;
  return parts.reduce<ReactNode[]>((acc, part, idx) => {
    if (idx % 2 === 0) {
      if (part.length > 0) acc.push(part);
    } else {
      acc.push(
        <span className="rag-editorial-bold" key={idx}>
          {part}
        </span>,
      );
    }
    return acc;
  }, []);
}

/**
 * Floating iOS Liquid Glass AI Twin chat drawer with live Hybrid RAG SSE streaming,
 * grounded source citation pills, and a collapsible TRACE observability panel.
 */
export function AiTwinChatDrawer({ isOpen, quickQueries, onClose }: AiTwinChatDrawerProps) {
  const [inputValue, setInputValue] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "system-welcome",
      sender: "system",
      meta: "SYSTEM / 00:01",
      content: INITIAL_ASSISTANT_MESSAGE,
    },
  ]);
  const [healthState, setHealthState] = useState<HealthCheckState>({
    status: "checking",
  });
  const [isStreaming, setIsStreaming] = useState(false);
  const [traceOpen, setTraceOpen] = useState(false);
  const [latestTelemetry, setLatestTelemetry] = useState<RagTelemetry | null>(null);
  const [expandedCitations, setExpandedCitations] = useState<Record<string, boolean>>({});

  const abortControllerRef = useRef<AbortController | null>(null);
  const contentEndRef = useRef<HTMLDivElement | null>(null);
  const pendingTokensRef = useRef<{ msgId: string; text: string }[]>([]);
  const rafRef = useRef<number | null>(null);

  const stopActiveStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    pendingTokensRef.current = [];
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((msg) => (msg.isStreaming ? { ...msg, isStreaming: false } : msg)),
    );
  }, []);

  // Flush accumulated SSE token deltas once per animation frame (~60fps) so
  // rapid token streams never cause React render thrashing.
  const flushPendingTokens = useCallback(() => {
    if (pendingTokensRef.current.length === 0) {
      rafRef.current = null;
      return;
    }
    const byId = new Map<string, string>();
    for (const { msgId, text } of pendingTokensRef.current) {
      byId.set(msgId, (byId.get(msgId) || "") + text);
    }
    pendingTokensRef.current = [];
    rafRef.current = null;
    setMessages((prev) =>
      prev.map((msg) => {
        const appended = byId.get(msg.id);
        return appended != null ? { ...msg, content: msg.content + appended } : msg;
      }),
    );
  }, []);

  // Check /api/health when the drawer opens (with Render cold-start retry); abort in-flight streams on close
  useEffect(() => {
    if (!isOpen) {
      stopActiveStream();
      return;
    }

    const controller = new AbortController();
    let retryTimer: number | null = null;
    setHealthState({ status: "checking" });

    const wakingTimer = window.setTimeout(() => {
      if (!controller.signal.aborted) {
        setHealthState((prev) => (prev.status === "checking" ? { status: "waking" } : prev));
      }
    }, 2500);

    const checkHealth = (attempt: number) => {
      fetchRagHealth(controller.signal, 10000)
        .then((data) => {
          window.clearTimeout(wakingTimer);
          if (!controller.signal.aborted) {
            setHealthState({ status: "online", data });
          }
        })
        .catch(() => {
          window.clearTimeout(wakingTimer);
          if (controller.signal.aborted) return;

          if (attempt < 3) {
            setHealthState({ status: "waking" });
            retryTimer = window.setTimeout(() => {
              if (!controller.signal.aborted) {
                checkHealth(attempt + 1);
              }
            }, 3000);
          } else {
            setHealthState({ status: "offline" });
          }
        });
    };

    checkHealth(1);

    return () => {
      window.clearTimeout(wakingTimer);
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      controller.abort();
    };
  }, [isOpen, stopActiveStream]);

  // Abort any active stream on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      pendingTokensRef.current = [];
    };
  }, []);

  // Smoothly auto-scroll to newest tokens
  useEffect(() => {
    if (!isOpen) return;
    contentEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isOpen]);

  const sendPrompt = useCallback(
    async (rawPrompt: string) => {
      const prompt = rawPrompt.trim();
      if (!prompt || isStreaming) return;

      const history: RagHistoryItem[] = messages
        .filter(
          (m) =>
            (m.sender === "user" || m.sender === "twin") &&
            !m.isError &&
            m.content.trim().length > 0,
        )
        .map((m) => ({
          role: m.sender === "user" ? "user" : "assistant",
          content: m.content,
        }));

      const userMsgId = createMessageId("user");
      const assistantMsgId = createMessageId("twin");

      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          sender: "user",
          meta: "YOU / QUERY",
          content: prompt,
        },
        {
          id: assistantMsgId,
          sender: "twin",
          meta: "TWIN / STREAMING",
          content: "",
          isStreaming: true,
        },
      ]);

      setInputValue("");
      setIsStreaming(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      await streamRagChat({
        message: prompt,
        history,
        signal: controller.signal,
        onMeta: (citations, telemetry) => {
          setHealthState((prev) =>
            prev.status === "waking" ? { status: "checking" } : prev,
          );
          setLatestTelemetry((prev) => ({ ...prev, ...telemetry }));
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId
                ? { ...msg, meta: "TWIN / STREAMING", citations, telemetry }
                : msg,
            ),
          );
        },
        onWaking: () => {
          setHealthState((prev) => (prev.status === "online" ? prev : { status: "waking" }));
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId && msg.content.length === 0
                ? { ...msg, meta: "TWIN / WAKING" }
                : msg,
            ),
          );
        },
        onToken: (text) => {
          pendingTokensRef.current.push({ msgId: assistantMsgId, text });
          if (rafRef.current === null) {
            rafRef.current = requestAnimationFrame(flushPendingTokens);
          }
        },
        onDone: (telemetry) => {
          setLatestTelemetry((prev) => ({ ...prev, ...telemetry }));
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId
                ? {
                    ...msg,
                    meta: "TWIN / GROUNDED",
                    isStreaming: false,
                    telemetry: { ...msg.telemetry, ...telemetry },
                  }
                : msg,
            ),
          );
        },
        onError: (errorMessage, isNetworkError) => {
          if (isNetworkError) {
            setHealthState({ status: "offline" });
          }
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId
                ? {
                    ...msg,
                    meta: "TWIN / ERROR",
                    content: errorMessage,
                    isStreaming: false,
                    isError: true,
                  }
                : msg,
            ),
          );
        },
      });

      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsStreaming(false);
    },
    [isStreaming, messages],
  );

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendPrompt(inputValue);
  };

  const toggleCitation = (key: string) => {
    setExpandedCitations((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const traceModeLabel =
    latestTelemetry?.mode ??
    (healthState.status === "online"
      ? healthState.data.embedding_mode === "hybrid"
        ? "HYBRID RRF"
        : "BM25"
      : "—");

  const activeModelLabel =
    latestTelemetry?.model || (healthState.status === "online" ? healthState.data.chat_model : "");

  return (
    <>
      <aside
        aria-hidden={!isOpen}
        className={isOpen ? "liquid-glass ai-twin-drawer is-open" : "liquid-glass ai-twin-drawer"}
      >
        <header className="drawer-header">
          <div aria-label="AI Twin" className="rag-robot-emblem" role="img">
            <RobotEmblem />
          </div>
          <div className="drawer-header-actions">
            <GlassPillButton
              aria-controls="rag-trace-panel"
              aria-expanded={traceOpen}
              className={traceOpen ? "rag-trace-toggle is-active is-expanded" : "rag-trace-toggle"}
              onClick={() => setTraceOpen((prev) => !prev)}
            >
              Trace
              <svg
                className="chevron"
                aria-hidden="true"
                fill="none"
                height="12"
                viewBox="0 0 12 12"
                width="12"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
              >
                <path d="M3 5l3 3 3-3" />
              </svg>
            </GlassPillButton>
            <button
              className="close-button"
              onClick={onClose}
              aria-label="Close chat"
              type="button"
            >
              ×
            </button>
          </div>
        </header>

        {traceOpen && (
          <div className="rag-trace-panel" id="rag-trace-panel">
            <div className="rag-trace-grid">
              <div className="rag-trace-metric">
                <span>MODE</span>
                <strong>{traceModeLabel.toUpperCase()}</strong>
              </div>
              <div className="rag-trace-metric">
                <span>RETRIEVAL</span>
                <strong>
                  {latestTelemetry?.retrieval_ms != null
                    ? `${latestTelemetry.retrieval_ms.toFixed(1)} ms`
                    : "—"}
                </strong>
              </div>
              <div className="rag-trace-metric">
                <span>GEN</span>
                <strong>
                  {latestTelemetry?.generation_ms != null
                    ? `${latestTelemetry.generation_ms.toFixed(0)} ms`
                    : "—"}
                </strong>
              </div>
              <div className="rag-trace-metric">
                <span>TOTAL</span>
                <strong>
                  {latestTelemetry?.total_ms != null
                    ? `${latestTelemetry.total_ms.toFixed(0)} ms`
                    : "—"}
                </strong>
              </div>
            </div>
            <div className="rag-trace-grid rag-trace-grid-row2">
              <div className="rag-trace-metric">
                <span>CHUNKS</span>
                <strong>
                  {latestTelemetry?.chunks_selected != null &&
                  latestTelemetry?.chunks_searched != null
                    ? `${latestTelemetry.chunks_selected}/${latestTelemetry.chunks_searched}`
                    : "—"}
                </strong>
              </div>
              <div className="rag-trace-metric">
                <span>MODEL</span>
                <strong title={activeModelLabel || "—"}>
                  {activeModelLabel.length > 20
                    ? `${activeModelLabel.slice(0, 20)}…`
                    : activeModelLabel || "—"}
                </strong>
              </div>
            </div>
          </div>
        )}

        <div className="drawer-content" aria-live="polite">
          {healthState.status === "waking" && (
            <div
              className="rag-offline-hint"
              role="status"
              style={{
                background: "rgba(255, 255, 255, 0.05)",
                borderColor: "rgba(255, 255, 255, 0.14)",
                color: "rgba(245, 245, 247, 0.8)",
                fontFamily: '"JetBrains Mono", "Courier New", monospace',
                fontSize: "12px",
              }}
            >
              Waking AI Twin engine — please wait a moment...
            </div>
          )}

          {healthState.status === "offline" && (
            <div className="rag-offline-hint" role="status">
              {RAG_API_BASE_URL.includes("localhost") || RAG_API_BASE_URL.includes("127.0.0.1") ? (
                <>
                  Backend unreachable at <code>localhost:8000</code>. Start with:{" "}
                  <code>uvicorn app.main:app --port 8000</code>
                </>
              ) : (
                "AI Twin engine is currently unreachable. Please try again in a moment."
              )}
            </div>
          )}

          {messages.length <= 1 && quickQueries.length > 0 && (
            <>
              <div className="query-label">Suggested prompts</div>
              <div className="query-list">
                {quickQueries.map((query) => (
                  <GlassPillButton
                    className="query-chip"
                    disabled={isStreaming}
                    key={query.label}
                    onClick={() => void sendPrompt(query.label)}
                  >
                    <span>{query.indexLabel}</span>
                    {query.label}
                  </GlassPillButton>
                ))}
              </div>
            </>
          )}

          {messages.map((msg) => {
            const isUser = msg.sender === "user";
            const isTwin = msg.sender === "twin";

            return (
              <div className="rag-message-group" key={msg.id}>
                {isTwin && <div className="message-meta">AI TWIN</div>}
                <div
                  className={[
                    "message",
                    isUser ? "reply" : "",
                    msg.isError ? "rag-error-message" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {isTwin ? (
                    <div className="message-body rag-assistant-content">
                      {formatAssistantMarkdown(msg.content || "")}
                    </div>
                  ) : (
                    msg.content || (msg.isStreaming ? "Retrieving context..." : "")
                  )}
                  {msg.isStreaming && <span className="rag-stream-cursor" />}
                </div>

                {isTwin && msg.citations && msg.citations.length > 0 && (
                  <div className="rag-citations">
                    {msg.citations.map((citation, idx) => {
                      const citationKey = `${msg.id}:${citation.id}`;
                      const isExpanded = Boolean(expandedCitations[citationKey]);

                      return (
                        <div className="rag-citation-item" key={citation.id}>
                          <button
                            aria-expanded={isExpanded}
                            className={
                              isExpanded ? "rag-citation-chip is-active" : "rag-citation-chip"
                            }
                            onClick={() => toggleCitation(citationKey)}
                            type="button"
                          >
                            {`${idx + 1}`.padStart(2, "0")} · {citation.section}
                          </button>
                          {isExpanded && (
                            <div className="rag-citation-excerpt">
                              <div className="rag-citation-excerpt-meta">
                                <span>{citation.source}</span>
                                <span>{Math.round(citation.score * 100)}%</span>
                              </div>
                              <p>{cleanMarkdown(citation.excerpt)}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          <div ref={contentEndRef} />
        </div>

        <form className="liquid-glass drawer-input" onSubmit={handleFormSubmit}>
          <GlassInput
            aria-label="Ask about my projects"
            disabled={isStreaming}
            onChange={(event) => setInputValue(event.target.value)}
            placeholder={
              isStreaming ? "Streaming grounded response..." : "Ask about my projects..."
            }
            value={inputValue}
          />
          {isStreaming ? (
            <button
              aria-label="Stop streaming response"
              className="submit-button rag-stop-button"
              onClick={stopActiveStream}
              type="button"
            >
              <StopSquare />
            </button>
          ) : (
            <button
              aria-label="Submit question"
              className="submit-button"
              disabled={!inputValue.trim()}
              type="submit"
            >
              <SendArrow />
            </button>
          )}
        </form>
      </aside>

      {isOpen && (
        <button
          aria-label="Close AI Twin overlay"
          className="drawer-scrim"
          onClick={onClose}
          type="button"
        />
      )}
    </>
  );
}
