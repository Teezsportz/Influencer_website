# Strategy Lab · 4C Research Agent

A chat-style strategy research agent for advertising agencies. Give it a brief and it runs live desk research through the **4Cs**, then mines insights and exports an editable **PowerPoint strategy deck**.

| Stage | What the agent researches | What you get |
|---|---|---|
| **1. Category** | Market size and growth, segments, price tiers, channels, regulation (ARCON, NAFDAC…), macro forces | Key data table, observations, **category codes** (break or own?) |
| **2. Competition** | 4–7 key players: positioning, propositions, pricing, recent campaigns, social and influencer presence | **Competitor landscape** table, **white space** and positioning-map axes |
| **3. Consumer** | Demographics, needs (jobs to be done), purchase journey, media habits, real conversations | **Personas**, "in their words" quotes |
| **4. Culture** | Cultural forces (rising, mainstream, fading), entertainment, social tensions, calendar moments | **Cultural forces** table, **moments that matter** |
| **5. Insights** | Synthesis across all four Cs | 3–5 insights as **Human Truth → Tension → Insight → Opportunity**, each with evidence and a strength score, plus **"So what for the brand"** |

Each stage builds on the ones before it. Every 4C stage ends with **Key data → What we're seeing → So what for the brand → Data gaps**.

**Evidence discipline:** every statistic carries its source and year, nothing is invented, and every observation is labelled **[Fact]** (published source), **[Signal]** (anecdotal or social) or **[Hypothesis]** (planner inference). Gaps are called out with suggestions for closing them.

**Nigeria-first:** unless the brief names another market, the agent researches Nigeria. It accounts for regional, class and language nuance and favours local sources such as NBS, NCC, NOI Polls, DataReportal, Nairametrics, Stears and BusinessDay. Web searches are localised to Lagos. Other markets work too: just type the market in the brief.

## How it works

- **Interface:** a ChatGPT-style web app (Next.js). It has a project sidebar, a brief form, live progress showing each web search as it runs, and a 5-step stage tracker. You can stop, re-run any stage, ask follow-up questions, and export a deck in one click.
- **Model:** Claude (`claude-opus-5-5`) on the Anthropic API with **server-side web search**. Each stage is one streamed request with up to 10 searches.
- **Deck export:** Claude distils the research into structured slide content (no new facts allowed), and the server builds a 16:9 `.pptx` with `pptxgenjs`. You can edit it in PowerPoint, Keynote or Google Slides.
- **Storage:** projects are saved in the browser (localStorage). Nothing is stored on a server. Each person's projects stay on their own browser.

```
src/
  config/brand.ts          ← app name, agency name, colours (app + deck)
  lib/prompts.ts           ← the agent's instructions: 4C stage guides, insight framework
  lib/anthropic.ts         ← model, effort, search limits
  lib/deck.ts              ← PowerPoint layout
  lib/deckSchema.ts        ← what goes on the slides
  app/api/research/route.ts← streaming research endpoint (Claude + web search)
  app/api/deck/route.ts    ← deck export endpoint
  components/              ← chat UI
```

## Run it locally

You need Node.js 20+ and an Anthropic API key (console.anthropic.com → API keys). From the repo root:

```bash
cd strategy-research-agent
```

```bash
npm install
```

```bash
cp .env.example .env.local
```

Put your key in `.env.local` as `ANTHROPIC_API_KEY=...`, then:

```bash
npm run dev
```

Open http://localhost:3000, click **Fill an example brief**, then **Start 4C research**.

## Deploy to Vercel

1. Push this repo to GitHub (already done if you're reading this there).
2. At vercel.com, choose **Add New → Project** and import the repo. Set **Root Directory** to `strategy-research-agent` (the app lives in this folder); keep the other Next.js defaults.
3. Under **Environment Variables**, add `ANTHROPIC_API_KEY`.
4. Deploy. Share the URL with your team.

**Time limits:** each stage is one request, capped at 300 seconds, which is the Vercel Hobby maximum. Stages normally finish in 1–4 minutes. If a stage is cut off, the app says so and you can **Re-run** it. On Vercel Pro you can raise `maxDuration` in `src/app/api/research/route.ts`.

> ⚠️ **No login by design.** Anyone with the URL can run research on your API key. Keep the URL internal, and set a **monthly spend limit** in the Anthropic Console (Settings → Limits). If you later want a team password, it's a small addition.

## Cost (rough guide)

A full 5-stage run uses about 30–45 web searches and a few hundred thousand input tokens. That works out to **roughly US$1–4 per complete 4C run**, plus a few cents per follow-up question or deck export. Track actual spend in the Anthropic Console. To cut cost, lower `MAX_SEARCHES_PER_STAGE` or set `RESEARCH_EFFORT=low`.

## Configuration

| Env var | Default | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | (required) | Your API key |
| `CLAUDE_MODEL` | `claude-opus-5-5` | Model for research and deck export |
| `RESEARCH_EFFORT` | `medium` | Reasoning depth for the 4C stages (`low` … `max`) |
| `INSIGHT_EFFORT` | `high` | Reasoning depth for the insight synthesis |
| `MAX_SEARCHES_PER_STAGE` | `10` | Web searches allowed per 4C stage |

**Rebrand:** edit `src/config/brand.ts` (app name, agency name, colours). The app and the deck both pick it up.

**Change the methodology:** edit `src/lib/prompts.ts`. For example, add your agency's own insight template, change the sources the agent favours, or add a new section to a stage.

## Good to know

- This is **desk research**. Treat [Signal] and [Hypothesis] items as leads to validate, and use the **Data gaps** section to plan primary research or social listening.
- Market-size figures from research firms often disagree. The agent shows the range and names each source. Check the key numbers before they go into a client deck.
- Projects live in your browser. Clearing browser data deletes them, so export a deck or copy the sections you need to keep.
