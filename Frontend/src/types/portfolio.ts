export type NavTab = "Index" | "Work" | "AI Lab" | "Info" | "Contact";

export interface PortfolioProject {
  id: string;
  title: string;
  category: Exclude<NavTab, "Index">;
  summary: string;
  stack: string[];
  year: string;
}

export interface RagCitation {
  id: string;
  source: string;
  section: string;
  score: number;
  excerpt: string;
}

export interface RagTelemetry {
  retrieval_ms?: number;
  generation_ms?: number;
  total_ms?: number;
  mode?: string;
  chunks_searched?: number;
  chunks_selected?: number;
  model?: string;
}

export interface RagHealthStatus {
  status: string;
  indexed_chunks: number;
  embedding_mode: "hybrid" | "bm25_only";
  chat_model: string;
}

export interface RagHistoryItem {
  role: "user" | "assistant";
  content: string;
}

export interface ChatMessage {
  id: string;
  sender: "system" | "twin" | "user";
  meta: string;
  content: string;
  citations?: RagCitation[];
  telemetry?: RagTelemetry;
  isStreaming?: boolean;
  isError?: boolean;
}

export interface QuickQueryItem {
  indexLabel: string;
  label: string;
  response: string;
}

export interface HeroEditorialSlide {
  id: string;
  indexLabel: string;
  microTag: string;
  headlineLines: [string, string];
  subSpec: string;
}

export interface TechStackLayer {
  code: string;
  label: string;
  items: readonly string[];
}

export interface StageState {
  isChatOpen: boolean;
  activeTab: NavTab;
}
