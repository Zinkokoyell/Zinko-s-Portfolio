import type { RagCitation, RagHealthStatus, RagHistoryItem, RagTelemetry } from "@/types/portfolio";

export const RAG_API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_RAG_API_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

export interface RagMetaPayload {
  type: "meta";
  citations: RagCitation[];
  telemetry: RagTelemetry;
}

export interface RagTokenPayload {
  type: "token";
  text: string;
}

export interface RagDonePayload {
  type: "done";
  telemetry: RagTelemetry;
}

export interface RagErrorPayload {
  type: "error";
  message: string;
}

type RagSseEvent = RagMetaPayload | RagTokenPayload | RagDonePayload | RagErrorPayload;

export interface StreamRagChatParams {
  message: string;
  history: RagHistoryItem[];
  signal?: AbortSignal;
  onMeta?: (citations: RagCitation[], telemetry: RagTelemetry) => void;
  onToken?: (text: string) => void;
  onDone?: (telemetry: RagTelemetry) => void;
  onWaking?: () => void;
  onError?: (message: string, isNetworkError?: boolean) => void;
}

function createLinkedTimeoutSignal(
  parentSignal: AbortSignal | undefined,
  timeoutMs: number,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(new DOMException("Timeout", "TimeoutError")), timeoutMs);

  const onParentAbort = () => controller.abort(parentSignal?.reason);
  if (parentSignal) {
    if (parentSignal.aborted) {
      controller.abort(parentSignal.reason);
    } else {
      parentSignal.addEventListener("abort", onParentAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      window.clearTimeout(timer);
      parentSignal?.removeEventListener("abort", onParentAbort);
    },
  };
}

function waitAbortable(ms: number, signal?: AbortSignal): Promise<boolean> {
  if (signal?.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      resolve(false);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Queries `/api/health` on the FastAPI Hybrid RAG backend.
 */
export async function fetchRagHealth(
  signal?: AbortSignal,
  timeoutMs = 12000,
): Promise<RagHealthStatus> {
  const { signal: linkedSignal, cleanup } = createLinkedTimeoutSignal(signal, timeoutMs);
  try {
    const response = await fetch(`${RAG_API_BASE_URL}/api/health`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: linkedSignal,
    });

    if (!response.ok) {
      throw new Error(`Health check failed with status ${response.status}`);
    }

    return (await response.json()) as RagHealthStatus;
  } finally {
    cleanup();
  }
}

/**
 * Streams a chat completion from `POST /api/chat` using a line-buffered
 * `ReadableStream` SSE parser so split network chunks never corrupt JSON frames.
 */
export async function streamRagChat({
  message,
  history,
  signal,
  onMeta,
  onToken,
  onDone,
  onWaking,
  onError,
}: StreamRagChatParams): Promise<void> {
  let response: Response | undefined;
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const wakingTimer = window.setTimeout(() => {
      onWaking?.();
    }, 2500);
    const { signal: attemptSignal, cleanup } = createLinkedTimeoutSignal(signal, 25000);

    try {
      response = await fetch(`${RAG_API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ message, history }),
        signal: attemptSignal,
      });
      window.clearTimeout(wakingTimer);
      cleanup();
      break;
    } catch (error) {
      window.clearTimeout(wakingTimer);
      cleanup();

      if (signal?.aborted) {
        return;
      }

      if (attempt < maxAttempts) {
        onWaking?.();
        const shouldContinue = await waitAbortable(3000, signal);
        if (!shouldContinue) return;
        continue;
      }

      onError?.(
        "Unable to reach the AI Twin backend at " +
          RAG_API_BASE_URL +
          ". If the server was sleeping, please retry in a few seconds.",
        true,
      );
      return;
    }
  }

  if (!response) return;

  if (!response.ok) {
    onError?.(
      `Backend returned HTTP ${response.status}. Verify the FastAPI server is healthy.`,
      false,
    );
    return;
  }

  if (!response.body) {
    onError?.("Streaming response body is unavailable in this browser.", false);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let receivedDone = false;

  const processFrame = (rawFrame: string) => {
    const lines = rawFrame.split(/\r?\n/);
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }

    if (dataLines.length === 0) return;

    const jsonText = dataLines.join("\n").trim();
    if (!jsonText) return;

    let parsed: RagSseEvent;
    try {
      parsed = JSON.parse(jsonText) as RagSseEvent;
    } catch {
      return;
    }

    switch (parsed.type) {
      case "meta":
        onMeta?.(parsed.citations ?? [], parsed.telemetry ?? {});
        break;
      case "token":
        if (typeof parsed.text === "string" && parsed.text.length > 0) {
          onToken?.(parsed.text);
        }
        break;
      case "done":
        receivedDone = true;
        onDone?.(parsed.telemetry ?? {});
        break;
      case "error":
        receivedDone = true;
        onError?.(parsed.message || "Unknown RAG generation error.", false);
        break;
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let boundaryIndex = buffer.search(/\r?\n\r?\n/);
      while (boundaryIndex !== -1) {
        const frame = buffer.slice(0, boundaryIndex);
        const delimiterMatch = buffer.slice(boundaryIndex).match(/^\r?\n\r?\n/);
        const delimiterLength = delimiterMatch ? delimiterMatch[0].length : 2;
        buffer = buffer.slice(boundaryIndex + delimiterLength);

        if (frame.trim()) {
          processFrame(frame);
        }

        boundaryIndex = buffer.search(/\r?\n\r?\n/);
      }
    }

    // Flush any trailing decoded bytes and remaining frame
    buffer += decoder.decode();
    if (buffer.trim()) {
      processFrame(buffer);
    }

    if (!receivedDone && !signal?.aborted) {
      onDone?.({});
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return;
    }
    onError?.("Stream interrupted while reading from the AI Twin backend.", true);
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Reader already released
    }
  }
}
