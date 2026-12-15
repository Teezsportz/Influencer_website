import Anthropic from "@anthropic-ai/sdk";

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

export const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5-5";

const asEffort = (v: string | undefined, d: Effort): Effort =>
  v && ["low", "medium", "high", "xhigh", "max"].includes(v) ? (v as Effort) : d;

export const RESEARCH_EFFORT = asEffort(process.env.RESEARCH_EFFORT, "medium");
export const INSIGHT_EFFORT = asEffort(process.env.INSIGHT_EFFORT, "high");
export const MAX_SEARCHES = Number(process.env.MAX_SEARCHES_PER_STAGE || 10);

/**
 * Betas used on every request:
 * - server-side fallback: if a safety classifier declines a (benign) request,
 *   the API retries it on Anthropic's recommended fallback model instead of failing.
 * - thinking display "updates": short progress notes between web searches,
 *   shown in the UI as the agent works.
 */
export const BETAS = ["server-side-fallback-2026-07-01", "thinking-display-updates-2026-08-18"];

/** Search location hint so results lean local (Lagos by default). */
export function userLocation(market: string) {
  const m = (market || "Nigeria").toLowerCase();
  const table: Record<string, { country: string; city?: string; timezone: string }> = {
    nigeria: { country: "NG", city: "Lagos", timezone: "Africa/Lagos" },
    ghana: { country: "GH", city: "Accra", timezone: "Africa/Accra" },
    kenya: { country: "KE", city: "Nairobi", timezone: "Africa/Nairobi" },
    "south africa": { country: "ZA", city: "Johannesburg", timezone: "Africa/Johannesburg" },
    "united kingdom": { country: "GB", city: "London", timezone: "Europe/London" },
    uk: { country: "GB", city: "London", timezone: "Europe/London" },
    "united states": { country: "US", timezone: "America/New_York" },
    usa: { country: "US", timezone: "America/New_York" },
  };
  const hit = Object.entries(table).find(([k]) => m.includes(k));
  if (!hit) return undefined;
  return { type: "approximate" as const, ...hit[1] };
}

/** A friendly message when the server has no API key configured. */
export function missingKeyResponse(): Response | null {
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) return null;
  return new Response(
    "The server has no Anthropic API key. Add ANTHROPIC_API_KEY to .env.local (local) or to your Vercel project's environment variables, then restart or redeploy.",
    { status: 500 },
  );
}
