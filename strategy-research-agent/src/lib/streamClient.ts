import type { ResearchRequest, StreamEvent } from "./types";

/** POST to /api/research and hand each streamed event to onEvent. */
export async function streamResearch(
  body: ResearchRequest,
  onEvent: (e: StreamEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const res = await fetch("/api/research", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok || !res.body) {
    onEvent({ type: "error", message: (await res.text().catch(() => "")) || `Request failed (${res.status})` });
    return;
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let sawEnd = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      try {
        const e = JSON.parse(line) as StreamEvent;
        if (e.type === "done" || e.type === "error") sawEnd = true;
        onEvent(e);
      } catch {
        /* ignore a malformed line */
      }
    }
  }
  if (!sawEnd && !signal.aborted) {
    onEvent({ type: "error", message: "The connection closed early (possibly a server time limit). Re-run this stage." });
  }
}
