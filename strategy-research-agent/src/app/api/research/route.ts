import Anthropic from "@anthropic-ai/sdk";
import { BETAS, client, missingKeyResponse, INSIGHT_EFFORT, MAX_SEARCHES, MODEL, RESEARCH_EFFORT, userLocation } from "@/lib/anthropic";
import { chatContext, stagePrompt, SYSTEM_PROMPT } from "@/lib/prompts";
import type { ResearchRequest, Source, StreamEvent } from "@/lib/types";

export const runtime = "nodejs";
// Deep research turns take minutes. 300s is the Vercel Hobby ceiling; raise it on Pro.
export const maxDuration = 300;

type BetaMessageParam = Anthropic.Beta.Messages.BetaMessageParam;

export async function POST(req: Request) {
  const noKey = missingKeyResponse();
  if (noKey) return noKey;
  let body: ResearchRequest;
  try {
    body = (await req.json()) as ResearchRequest;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }
  if (!body?.brief?.brand || !body?.brief?.category) {
    return new Response("Brief needs at least a brand and a category", { status: 400 });
  }

  const isStage = body.mode === "stage";
  const stage = body.stage ?? "category";
  const findings = body.findings ?? {};

  let messages: BetaMessageParam[];
  if (isStage) {
    messages = [{ role: "user", content: stagePrompt(stage, body.brief, findings) }];
  } else {
    const turns = (body.chat ?? []).filter((t) => t.content?.trim()).slice(-20);
    if (!turns.length || turns[turns.length - 1].role !== "user") {
      return new Response("Chat needs a user message last", { status: 400 });
    }
    // Project context rides along in the first user turn.
    const ctx = chatContext(body.brief, findings);
    messages = turns.map((t, i) => ({
      role: t.role,
      content: i === 0 ? `${ctx}\n\n---\n\n${t.content}` : t.content,
    }));
    if (messages[0].role !== "user") messages.unshift({ role: "user", content: ctx });
  }

  const effort = isStage && stage === "insights" ? INSIGHT_EFFORT : RESEARCH_EFFORT;
  const maxUses = isStage ? (stage === "insights" ? 3 : MAX_SEARCHES) : 5;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: StreamEvent) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      const sources = new Map<string, Source>();
      let progress = ""; // accumulates the current progress-note (thinking update) block

      try {
        // Loop to resume server-tool turns that come back with stop_reason "pause_turn".
        for (let round = 0; round < 6; round++) {
          const s = client.beta.messages.stream(
            {
              model: MODEL,
              max_tokens: 32000,
              betas: BETAS,
              fallbacks: "default",
              system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
              thinking: { type: "adaptive", display: "updates" },
              output_config: { effort },
              tools: [
                {
                  type: "web_search_20260318",
                  name: "web_search",
                  max_uses: maxUses,
                  ...(userLocation(body.brief.market) ? { user_location: userLocation(body.brief.market) } : {}),
                },
              ],
              messages,
            },
            { signal: req.signal },
          );

          const toolInputs = new Map<number, string>();
          for await (const ev of s) {
            if (ev.type === "content_block_start") {
              if (ev.content_block.type === "server_tool_use") toolInputs.set(ev.index, "");
              if (ev.content_block.type === "thinking") progress = "";
            } else if (ev.type === "content_block_delta") {
              const d = ev.delta;
              if (d.type === "text_delta") send({ type: "text", text: d.text });
              else if (d.type === "thinking_delta") progress += d.thinking;
              else if (d.type === "input_json_delta" && toolInputs.has(ev.index)) {
                toolInputs.set(ev.index, toolInputs.get(ev.index)! + d.partial_json);
              } else if (d.type === "citations_delta" && d.citation.type === "web_search_result_location") {
                const { url, title } = d.citation;
                if (!sources.has(url)) {
                  sources.set(url, { url, title: title || url });
                  send({ type: "sources", sources: [...sources.values()] });
                }
              }
            } else if (ev.type === "content_block_stop") {
              if (toolInputs.has(ev.index)) {
                try {
                  const q = JSON.parse(toolInputs.get(ev.index) || "{}").query;
                  if (q) send({ type: "activity", text: `Searching: ${q}` });
                } catch {
                  /* partial input; nothing to show */
                }
                toolInputs.delete(ev.index);
              } else if (progress.trim()) {
                send({ type: "activity", text: progress.trim().slice(0, 240) });
                progress = "";
              }
            }
          }

          const final = await s.finalMessage();
          if (final.stop_reason === "pause_turn") {
            messages = [...messages, { role: "assistant", content: final.content as Anthropic.Beta.Messages.BetaContentBlockParam[] }];
            continue;
          }
          if (final.stop_reason === "refusal") {
            send({ type: "error", message: "The model declined this request. Try rephrasing the brief." });
          } else if (final.stop_reason === "max_tokens") {
            send({ type: "activity", text: "Output hit the length limit; the section may be cut short." });
          }
          break;
        }
        send({ type: "done" });
      } catch (err) {
        if (req.signal.aborted) {
          // The user pressed Stop; nothing more to send.
        } else if (err instanceof Anthropic.AuthenticationError) {
          send({ type: "error", message: "Anthropic API key is missing or invalid. Set ANTHROPIC_API_KEY." });
        } else if (err instanceof Anthropic.RateLimitError) {
          send({ type: "error", message: "Rate limited by the Anthropic API. Wait a minute and retry." });
        } else if (err instanceof Anthropic.APIError) {
          send({ type: "error", message: `Anthropic API error ${err.status ?? ""}: ${err.message}` });
        } else {
          send({ type: "error", message: err instanceof Error ? err.message : "Unknown error" });
        }
      } finally {
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
