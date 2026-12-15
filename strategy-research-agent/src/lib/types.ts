export type StageKey = "category" | "competition" | "consumer" | "culture" | "insights";

export const STAGES: { key: StageKey; label: string; short: string; blurb: string }[] = [
  { key: "category", label: "Category", short: "Category", blurb: "Market size, growth, segments, channels, regulation, category codes" },
  { key: "competition", label: "Competition", short: "Competition", blurb: "Key players, positioning, propositions, recent campaigns, white space" },
  { key: "consumer", label: "Consumer", short: "Consumer", blurb: "Who they are, needs, journey, media habits, what they say" },
  { key: "culture", label: "Culture", short: "Culture", blurb: "Cultural forces, trends, conversations, moments, tensions" },
  { key: "insights", label: "Insights", short: "Insights", blurb: "Human Truth → Tension → Insight → Opportunity" },
];

export interface Brief {
  brand: string;
  category: string;
  market: string; // defaults to Nigeria
  objective: string;
  audience?: string;
  competitors?: string;
  context?: string;
}

export interface Source {
  title: string;
  url: string;
}

export type StageStatus = "idle" | "running" | "done" | "error";

export interface StageResult {
  status: StageStatus;
  content: string;
  sources: Source[];
  activity: string[]; // searches and progress notes shown while it runs
  error?: string;
  updatedAt?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  activity?: string[];
  pending?: boolean;
  error?: string;
}

export interface Project {
  id: string;
  title: string;
  brief: Brief;
  createdAt: number;
  updatedAt: number;
  stages: Record<StageKey, StageResult>;
  chat: ChatMessage[];
}

/** Events streamed from /api/research as newline-delimited JSON. */
export type StreamEvent =
  | { type: "activity"; text: string }
  | { type: "text"; text: string }
  | { type: "sources"; sources: Source[] }
  | { type: "done" }
  | { type: "error"; message: string };

export interface ResearchRequest {
  mode: "stage" | "chat";
  brief: Brief;
  stage?: StageKey;
  /** Completed stage outputs, so later stages and the chat can build on them. */
  findings: Partial<Record<StageKey, string>>;
  /** Chat mode: prior turns plus the new user message last. */
  chat?: { role: "user" | "assistant"; content: string }[];
}
