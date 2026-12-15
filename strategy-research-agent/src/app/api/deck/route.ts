import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { BETAS, client, missingKeyResponse, MODEL } from "@/lib/anthropic";
import { buildDeck } from "@/lib/deck";
import { DeckSchema } from "@/lib/deckSchema";
import { briefBlock, findingsBlock } from "@/lib/prompts";
import type { Brief, Source, StageKey } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;

interface DeckRequest {
  brief: Brief;
  findings: Partial<Record<StageKey, string>>;
  sources: Source[];
}

const DECK_SYSTEM = `You turn 4C strategy research into the content of a client-ready PowerPoint deck. Use only what is in the research; never add new facts, numbers or sources. Distil hard: slides need short, punchy lines that respect the character limits in the schema. Keep every number with its source and year. Write in British English.`;

export async function POST(req: Request) {
  const noKey = missingKeyResponse();
  if (noKey) return noKey;
  let body: DeckRequest;
  try {
    body = (await req.json()) as DeckRequest;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }
  const findings = body.findings ?? {};
  if (!Object.values(findings).some((v) => v?.trim())) {
    return new Response("Run at least one research stage before exporting.", { status: 400 });
  }

  try {
    const msg = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: BETAS.filter((b) => b.startsWith("server-side-fallback")),
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(DeckSchema) },
      system: DECK_SYSTEM,
      messages: [
        {
          role: "user",
          content: `${briefBlock(body.brief)}\n\n${findingsBlock(findings)}\n\nCreate the deck content.`,
        },
      ],
    });

    if (msg.stop_reason === "refusal") return new Response("The model declined to build this deck.", { status: 422 });
    if (msg.stop_reason === "max_tokens") return new Response("Deck content was too long; try again.", { status: 502 });
    const deck = msg.parsed_output;
    if (!deck) return new Response("Could not structure the deck content; try again.", { status: 502 });

    const buf = await buildDeck(deck, body.brief, body.sources ?? []);
    const name = `${body.brief.brand} 4C Research`.replace(/[^\w\- ]+/g, "").trim() || "4C Research";
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="${name}.pptx"`,
      },
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) return new Response("Anthropic API key missing or invalid.", { status: 401 });
    if (err instanceof Anthropic.RateLimitError) return new Response("Rate limited; retry in a minute.", { status: 429 });
    if (err instanceof Anthropic.APIError) return new Response(`Anthropic API error: ${err.message}`, { status: 502 });
    console.error(err);
    return new Response(err instanceof Error ? err.message : "Deck build failed", { status: 500 });
  }
}
