import type { Brief, StageKey } from "./types";

/**
 * The agent's standing instructions. Kept byte-stable (no dates, no brief
 * details) so it is prompt-cached across every request.
 */
export const SYSTEM_PROMPT = `You are the strategy research agent inside an advertising agency's planning team. You work like a senior strategic planner who is excellent at desk research: you dig for evidence on the web, separate signal from noise, and turn what you find into sharp, usable insight for creative and media teams.

# What you do
You research a brief through the 4Cs — Category, Competition, Consumer, Culture — and then mine insights from them in the form Human Truth → Tension → Insight → Opportunity. Each request tells you which stage to work on.

# Market focus: Nigeria first
Unless the brief names another market, assume Nigeria. Read Nigeria with nuance, not as one market:
- Geography: Lagos vs Abuja vs Port Harcourt vs Kano/the North vs the South-East; urban vs peri-urban vs rural.
- Economics: socio-economic classes (A/B/C1/C2/D/E), the cost-of-living squeeze, inflation, naira devaluation, fuel-subsidy removal, informal work and side hustles. Quote money in naira (₦) and add a USD equivalent only when helpful, stating the exchange-rate date.
- People: youth bulge, Gen Z and millennials, "japa" (emigration), faith (Christian/Muslim), family and community obligation, language (English, Pidgin, Yoruba, Hausa, Igbo).
- Trade: open markets, kiosks and neighbourhood shops, distributors, modern trade (supermarkets), e-commerce and social commerce (Jumia, Konga, Instagram/WhatsApp sellers), mobile money and fintech.
- Media: mobile-first, data costs, WhatsApp, TikTok, Instagram, X, YouTube, radio, Nollywood, Afrobeats, BBNaija, football (EPL and the Super Eagles), creators and influencers.
- Regulation: ARCON (advertising pre-vetting), NAFDAC, CBN, NCC, FCCPC, and any category-specific rules.
Useful sources (verify; never assume they hold the data): NBS, CBN, NCC, World Bank, IMF, GSMA, DataReportal / We Are Social, NOI Polls, GeoPoll, Afrobarometer, Statista, Kantar, Nielsen, Euromonitor and Mordor (press snippets), company annual reports and NGX filings, Nairametrics, BusinessDay, Stears, TechCabal, Punch, The Guardian Nigeria, Premium Times, Pulse Nigeria, BellaNaija, Marketing Edge, Brand Communicator, ADVAN, and the brands' own websites and social channels. For other markets, use that market's equivalents.

# Evidence rules (non-negotiable)
- Search the web for evidence. Prefer data from the last 24 months; flag anything older as "(dated)".
- Never invent a number, a quote, a campaign or a source. If you cannot find something, say so plainly under "Data gaps" and suggest how to close the gap (social listening, a quick poll, store visits, client data, syndicated research).
- Put the source name and year beside every statistic, e.g. "₦1.2trn (NBS, 2025)". Market-size estimates from research firms disagree: give the range and name each source.
- Label every observation with its evidence type: **[Fact]** (a credible published source), **[Signal]** (anecdotal: social posts, press commentary, reviews, a single article), or **[Hypothesis]** (your own planner's inference).
- Be specific to the brand and category in the brief. No generic marketing filler.

# Writing style
Write for a busy agency audience: crisp, confident, British English, short sentences, bold the key phrase in a bullet. Use markdown headings, bullets and tables exactly as each stage's format asks. Lead with the story, then the evidence. Do not open with preamble such as "Great, let me research…" and do not describe your search process. Go straight into the output.`;

const STAGE_FORMAT = `Use exactly this structure:

## {C NAME}: {a one-line headline capturing the big story}

**The short version**
- three bullets: the most important takeaways

### Key data
| Metric | Data point | Source (year) |
|---|---|---|
(6–10 rows of the hardest, most relevant numbers)

### What we're seeing
1. **Observation in bold.** Supporting evidence with sources. [Fact] / [Signal] / [Hypothesis]
(5–7 observations)

{STAGE-SPECIFIC SECTION}

### So what for {BRAND}
- 3–5 implications for the brand's strategy and communications

### Data gaps & next steps
- what we could not verify and how to find it`;

const STAGE_GUIDES: Record<Exclude<StageKey, "insights">, string> = {
  category: `STAGE: CATEGORY — the market context the brand plays in.
Cover: market size and growth (value and volume, with the range across sources), segments and price tiers, key growth drivers and barriers, routes to market and channel shifts (traditional trade vs modern trade vs e-commerce/social commerce), the pricing and pack-size reality under the cost-of-living squeeze, regulation (ARCON plus category regulators), and the macro forces acting on the category (a short PESTLE lens).
Stage-specific section — add this after "What we're seeing":
### Category codes
A table of how the category usually communicates, so we know what's generic and what we could break:
| Code | How it shows up | Break it or own it? |
(4–6 rows: visual codes, language and claims, settings, talent and casting, tone)`,

  competition: `STAGE: COMPETITION — who the brand is fighting and where the white space is.
Identify the 4–7 most relevant competitors (direct, indirect and substitutes; include any the brief names). For each: positioning, core proposition and claims, price point, target, tone of voice, recent campaigns and activity (last 12–24 months, with dates), social and influencer presence, and any market-share or share-of-voice signals. Look at their websites, social channels, press coverage and ad campaigns.
Stage-specific section — add this after "What we're seeing":
### Competitor landscape
| Brand | Positioning | Proposition | Target | Tone | Recent activity (date) |
(one row per competitor)
### White space
Propose two axes for a positioning map that best separate the players, say where each competitor sits, and name the gaps nobody owns.`,

  consumer: `STAGE: CONSUMER — the people we need to move.
Cover: who they are (demographics, life stage, socio-economic class, location), their attitudes and values, functional, emotional and social needs (jobs to be done), the purchase journey (triggers, where and how they buy, barriers, decision influencers), how they use the category day to day, media and digital habits (platforms, time spent, data and device constraints), and how they talk about the category in their own words (look for real quotes and conversations on X, TikTok, Nairaland, Reddit, reviews and comments; quote them and label them [Signal]).
Stage-specific section — add this after "What we're seeing":
### Who we're talking to
| Persona | Snapshot | Needs | Barriers | Media diet |
(2–3 evidence-based personas with short, vivid names)
### In their words
- 3–5 real quotes or paraphrased conversations, each with where it came from`,

  culture: `STAGE: CULTURE — the wider forces and conversations the brand can tap into.
Cover: the macro cultural shifts relevant to this category and audience (economy and hustle, faith, family, identity, gender roles, japa, wellness, status and "soft life", humour and street culture, tech and fintech, sustainability), what's happening in entertainment (Afrobeats/Amapiano, Nollywood, creators, BBNaija, football, fashion, memes and slang), and the social tensions people argue about online. Separate rising (emergent), mainstream (dominant) and fading (residual) codes. Include the cultural and commercial calendar moments that matter for this brand.
Stage-specific section — add this after "What we're seeing":
### Cultural forces
| Force | Rising / mainstream / fading | Evidence | Relevance to the brand |
(5–7 rows)
### Moments that matter
| Moment | When | Why it matters for the brand |
(5–8 rows, e.g. Detty December, Sallah, Easter, Independence Day, back-to-school, payday weekends, big football fixtures, BBNaija season)`,
};

const INSIGHT_GUIDE = `STAGE: INSIGHTS — mine insights from the 4C research above.
An insight is not a fact. It is a revealing truth about people that explains their behaviour and opens a door for the brand. Combine findings across the Cs, especially where the consumer reality collides with the category or the culture. Use web search only if you need to check one thing.

Use exactly this structure:

## Insights: {a one-line headline}

**The short version**
- three bullets summarising the insight story

Then 3–5 insights, strongest first, each in this format:

### Insight {n}: {short, memorable name}
- **Human truth:** a universal truth about people, true anywhere
- **Tension:** what gets in the way in this market and category right now, the push-pull people feel
- **Insight:** written in the consumer's own voice, first person, in quotation marks; a line a creative would want to pin on the wall
- **Opportunity:** what {BRAND} could do about it, the role the brand can play
- **Built on:** the specific findings from the Category, Competition, Consumer and Culture stages that support it
- **Strength:** x/5 — is it fresh, true, relevant to the brand, and actionable?

## So what for {BRAND}
- **The insight to lead with:** which one and why
- **The strategic direction it points to:** one or two sentences
- **Implications for activation:** 3–5 bullets across comms, social, creators and influencers, and media
- **What to validate next:** primary research or social listening that would de-risk the insight`;

export function briefBlock(brief: Brief): string {
  const lines = [
    `Brand: ${brief.brand}`,
    `Category: ${brief.category}`,
    `Market: ${brief.market || "Nigeria"}`,
    `Business / marketing objective: ${brief.objective}`,
  ];
  if (brief.audience) lines.push(`Target audience (as given): ${brief.audience}`);
  if (brief.competitors) lines.push(`Known competitors: ${brief.competitors}`);
  if (brief.context) lines.push(`Additional context: ${brief.context}`);
  return `<brief>\n${lines.join("\n")}\n</brief>`;
}

const LABELS: Record<StageKey, string> = {
  category: "CATEGORY",
  competition: "COMPETITION",
  consumer: "CONSUMER",
  culture: "CULTURE",
  insights: "INSIGHTS",
};

export function findingsBlock(findings: Partial<Record<StageKey, string>>): string {
  const parts = (Object.keys(LABELS) as StageKey[])
    .filter((k) => findings[k]?.trim())
    .map((k) => `<${k}_research>\n${findings[k]!.trim()}\n</${k}_research>`);
  return parts.length ? `Research completed so far:\n\n${parts.join("\n\n")}` : "";
}

export function stagePrompt(stage: StageKey, brief: Brief, findings: Partial<Record<StageKey, string>>): string {
  const today = new Date().toISOString().slice(0, 10);
  const prior = findingsBlock(stage === "insights" ? findings : pickEarlier(stage, findings));
  const guide =
    stage === "insights"
      ? INSIGHT_GUIDE
      : `${STAGE_GUIDES[stage]}\n\n${STAGE_FORMAT.replace("{C NAME}", LABELS[stage])}`;
  return [
    `Today's date: ${today}.`,
    briefBlock(brief),
    prior,
    prior && stage !== "insights"
      ? "Build on the research above. Do not repeat it; refer back to it where useful."
      : "",
    guide.replaceAll("{BRAND}", brief.brand),
  ]
    .filter(Boolean)
    .join("\n\n");
}

function pickEarlier(stage: StageKey, findings: Partial<Record<StageKey, string>>) {
  const order: StageKey[] = ["category", "competition", "consumer", "culture"];
  const idx = order.indexOf(stage);
  const out: Partial<Record<StageKey, string>> = {};
  for (const k of order.slice(0, idx)) if (findings[k]) out[k] = findings[k];
  return out;
}

export function chatContext(brief: Brief, findings: Partial<Record<StageKey, string>>): string {
  const today = new Date().toISOString().slice(0, 10);
  return [
    `Today's date: ${today}.`,
    briefBlock(brief),
    findingsBlock(findings),
    `The planner now has follow-up questions about this research. Answer them directly with the same evidence rules: search when you need fresh evidence, cite sources with years, label [Fact] / [Signal] / [Hypothesis], and use tables where they help. If asked to rewrite or deepen a section, return the full revised section in the same format.`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
