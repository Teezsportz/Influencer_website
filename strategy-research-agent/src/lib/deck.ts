import PptxGenJS from "pptxgenjs";
import { brand } from "@/config/brand";
import type { Deck } from "./deckSchema";
import type { Brief, Source } from "./types";

const C = brand.colors;
const FONT = brand.deckFont;
const W = 13.333; // LAYOUT_WIDE, inches
const H = 7.5;
const M = 0.6; // margin

const clip = (s: string | undefined, n: number) => {
  const t = (s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
};

const C_LABEL: Record<string, string> = {
  category: "Category",
  competition: "Competition",
  consumer: "Consumer",
  culture: "Culture",
};
const C_COLOR: Record<string, string> = {
  category: C.category,
  competition: C.competition,
  consumer: C.consumer,
  culture: C.culture,
  insights: C.insights,
};
const EVIDENCE_COLOR: Record<string, string> = { Fact: "0E9F6E", Signal: "D98A00", Hypothesis: "7A4FD6" };

export async function buildDeck(deck: Deck, brief: Brief, sources: Source[]): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = brand.agencyName;
  pptx.company = brand.agencyName;
  pptx.title = deck.title;

  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  pptx.defineSlideMaster({
    title: "CONTENT",
    background: { color: C.paper },
    objects: [
      { line: { x: M, y: H - 0.5, w: W - 2 * M, h: 0, line: { color: C.line, width: 0.75 } } },
      {
        text: {
          text: `${brand.appName} · ${brand.agencyName} · ${brief.brand}`,
          options: { x: M, y: H - 0.45, w: 8, h: 0.3, fontFace: FONT, fontSize: 9, color: C.muted },
        },
      },
    ],
    slideNumber: { x: W - M - 0.6, y: H - 0.45, w: 0.6, h: 0.3, fontFace: FONT, fontSize: 9, color: C.muted, align: "right" },
  });

  /** Standard content slide: small coloured kicker + title. */
  const content = (kicker: string, title: string, color: string = C.accent) => {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    s.addShape(pptx.ShapeType.rect, { x: M, y: 0.45, w: 0.12, h: 0.32, fill: { color }, line: { color } });
    s.addText(kicker.toUpperCase(), {
      x: M + 0.22, y: 0.42, w: 8, h: 0.38, fontFace: FONT, fontSize: 11, bold: true, color, charSpacing: 2, margin: 0,
    });
    s.addText(clip(title, 110), {
      x: M, y: 0.85, w: W - 2 * M, h: 0.9, fontFace: FONT, fontSize: 24, bold: true, color: C.ink, valign: "top", margin: 0,
    });
    return s;
  };

  const bullets = (items: string[], size = 14) =>
    items.map((t) => ({ text: t, options: { bullet: { code: "25A0" }, paraSpaceAfter: 8, fontSize: size } }));

  // 1. Cover
  {
    const s = pptx.addSlide();
    s.background = { color: C.ink };
    s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.25, h: H, fill: { color: C.accent }, line: { color: C.accent } });
    s.addText(`${brand.appName.toUpperCase()} · ${brand.tagline.toUpperCase()}`, {
      x: 1, y: 1.3, w: 11, h: 0.4, fontFace: FONT, fontSize: 12, bold: true, color: C.accent, charSpacing: 3, margin: 0,
    });
    s.addText(clip(deck.title, 70), {
      x: 1, y: 2.0, w: 11.3, h: 1.8, fontFace: FONT, fontSize: 44, bold: true, color: C.paper, valign: "top", margin: 0,
    });
    s.addText(clip(deck.subtitle, 80), { x: 1, y: 3.9, w: 11, h: 0.5, fontFace: FONT, fontSize: 20, color: "C9CDD4", margin: 0 });
    s.addText(`Prepared by ${brand.agencyName} · ${date}`, {
      x: 1, y: 6.3, w: 11, h: 0.4, fontFace: FONT, fontSize: 12, color: "9CA3AF", margin: 0,
    });
  }

  // 2. The brief
  {
    const s = content("The brief", `What we set out to understand for ${brief.brand}`);
    const rows: [string, string | undefined][] = [
      ["Brand", brief.brand],
      ["Category", brief.category],
      ["Market", brief.market || "Nigeria"],
      ["Objective", brief.objective],
      ["Audience", brief.audience],
      ["Competitors", brief.competitors],
      ["Context", brief.context],
    ];
    s.addTable(
      rows
        .filter(([, v]) => v && v.trim())
        .map(([k, v]) => [
          { text: k, options: { bold: true, color: C.muted, fontSize: 13 } },
          { text: clip(v, 260), options: { color: C.ink, fontSize: 13 } },
        ]),
      { x: M, y: 1.9, w: W - 2 * M, colW: [2.2, W - 2 * M - 2.2], fontFace: FONT, border: { type: "solid", color: C.line, pt: 0.75 }, margin: 0.1 },
    );
  }

  // 3. Executive summary
  {
    const s = content("Executive summary", "The story in one page");
    s.addText(bullets(deck.executiveSummary.slice(0, 5).map((t) => clip(t, 170)), 17), {
      x: M, y: 1.95, w: W - 2 * M, h: 4.8, fontFace: FONT, color: C.ink, valign: "top",
    });
  }

  // 4. Approach
  {
    const s = content("Approach", "Desk research through the 4Cs, then insight mining");
    const steps = [
      ["Category", "The market and its codes", C.category],
      ["Competition", "Who we fight, where the gaps are", C.competition],
      ["Consumer", "Who we move and why", C.consumer],
      ["Culture", "The forces we can tap", C.culture],
      ["Insights", "Truth → Tension → Insight → Opportunity", C.insights],
    ];
    const bw = 2.1, gap = 0.33;
    steps.forEach(([name, desc, col], i) => {
      const x = M + i * (bw + gap);
      s.addShape(pptx.ShapeType.roundRect, { x, y: 2.4, w: bw, h: 2.2, fill: { color: col }, line: { color: col }, rectRadius: 0.08 });
      s.addText(name, { x: x + 0.15, y: 2.6, w: bw - 0.3, h: 0.5, fontFace: FONT, fontSize: 18, bold: true, color: C.paper, margin: 0 });
      s.addText(desc, { x: x + 0.15, y: 3.2, w: bw - 0.3, h: 1.2, fontFace: FONT, fontSize: 12, color: C.paper, valign: "top", margin: 0 });
      if (i < steps.length - 1)
        s.addText("→", { x: x + bw, y: 3.2, w: gap, h: 0.5, fontFace: FONT, fontSize: 18, color: C.muted, align: "center", margin: 0 });
    });
    s.addText("Every number carries its source and year. Observations are labelled Fact (published source), Signal (anecdotal or social) or Hypothesis (planner inference).", {
      x: M, y: 5.2, w: W - 2 * M, h: 0.8, fontFace: FONT, fontSize: 12, color: C.muted, italic: true,
    });
  }

  // 5. One block per C
  for (const sec of deck.sections) {
    const col = C_COLOR[sec.key];
    const label = C_LABEL[sec.key];

    // Divider
    {
      const s = pptx.addSlide();
      s.background = { color: col };
      s.addText(label.toUpperCase(), {
        x: 1, y: 2.3, w: 11, h: 0.6, fontFace: FONT, fontSize: 16, bold: true, color: C.paper, charSpacing: 4, margin: 0,
      });
      s.addText(clip(sec.headline, 100), {
        x: 1, y: 3.0, w: 11.3, h: 2, fontFace: FONT, fontSize: 34, bold: true, color: C.paper, valign: "top", margin: 0,
      });
    }

    // Key data
    {
      const s = content(`${label} · key data`, sec.headline, col);
      const stats = sec.keyStats.slice(0, 4);
      const n = Math.max(stats.length, 1);
      const gap = 0.3;
      const cw = (W - 2 * M - gap * (n - 1)) / n;
      stats.forEach((st, i) => {
        const x = M + i * (cw + gap);
        s.addShape(pptx.ShapeType.rect, { x, y: 2.2, w: cw, h: 3.6, fill: { color: "F6F7F9" }, line: { color: C.line } });
        s.addShape(pptx.ShapeType.rect, { x, y: 2.2, w: cw, h: 0.08, fill: { color: col }, line: { color: col } });
        s.addText(clip(st.value, 14), {
          x: x + 0.25, y: 2.55, w: cw - 0.5, h: 1.1, fontFace: FONT, fontSize: 40, bold: true, color: col, fit: "shrink", margin: 0,
        });
        s.addText(clip(st.label, 90), {
          x: x + 0.25, y: 3.75, w: cw - 0.5, h: 1.3, fontFace: FONT, fontSize: 14, color: C.ink, valign: "top", margin: 0,
        });
        s.addText(`Source: ${clip(st.source, 50)}`, {
          x: x + 0.25, y: 5.15, w: cw - 0.5, h: 0.45, fontFace: FONT, fontSize: 10, color: C.muted, italic: true, margin: 0,
        });
      });
    }

    // Observations + so what
    {
      const s = content(`${label} · what we're seeing`, sec.headline, col);
      const leftW = 7.6;
      const obs = sec.observations.slice(0, 5);
      obs.forEach((o, i) => {
        const y = 1.95 + i * 0.92;
        const ec = EVIDENCE_COLOR[o.evidence] ?? C.muted;
        s.addText(o.evidence.toUpperCase(), {
          x: M, y: y + 0.05, w: 1.15, h: 0.28, fontFace: FONT, fontSize: 8, bold: true, color: C.paper, align: "center",
          fill: { color: ec }, margin: 0,
        });
        s.addText(clip(o.point, 170), {
          x: M + 1.3, y, w: leftW - 1.3, h: 0.85, fontFace: FONT, fontSize: 13, color: C.ink, valign: "top", margin: 0,
        });
      });
      const px = M + leftW + 0.35;
      const pw = W - M - px;
      s.addShape(pptx.ShapeType.rect, { x: px, y: 1.95, w: pw, h: 4.75, fill: { color: C.ink }, line: { color: C.ink } });
      s.addText(`SO WHAT FOR ${brief.brand.toUpperCase()}`, {
        x: px + 0.25, y: 2.1, w: pw - 0.5, h: 0.4, fontFace: FONT, fontSize: 11, bold: true, color: col === C.ink ? C.accent : "FFFFFF", charSpacing: 2, margin: 0,
      });
      s.addText(bullets(sec.implications.slice(0, 4).map((t) => clip(t, 140)), 13), {
        x: px + 0.25, y: 2.6, w: pw - 0.5, h: 3.9, fontFace: FONT, color: C.paper, valign: "top",
      });
    }

    // C-specific extras
    if (sec.key === "competition" && deck.competitors.length) {
      const s = content("Competition · landscape", "How the key players position themselves", col);
      const head = ["Brand", "Positioning", "Proposition", "Recent activity"].map((t) => ({
        text: t, options: { bold: true, color: C.paper, fill: { color: col }, fontSize: 12 },
      }));
      const rows = deck.competitors.slice(0, 6).map((c) => [
        { text: clip(c.brand, 30), options: { bold: true, fontSize: 12 } },
        { text: clip(c.positioning, 80), options: { fontSize: 11 } },
        { text: clip(c.proposition, 80), options: { fontSize: 11 } },
        { text: clip(c.recentActivity, 90), options: { fontSize: 11 } },
      ]);
      s.addTable([head, ...rows], {
        x: M, y: 1.95, w: W - 2 * M, colW: [2.0, 3.3, 3.3, W - 2 * M - 8.6], fontFace: FONT, color: C.ink,
        border: { type: "solid", color: C.line, pt: 0.75 }, margin: 0.08, valign: "middle",
      });
    }

    if (sec.key === "consumer" && deck.personas.length) {
      const s = content("Consumer · who we're talking to", "The people behind the numbers", col);
      const ps = deck.personas.slice(0, 3);
      const gap = 0.3;
      const cw = (W - 2 * M - gap * (ps.length - 1)) / ps.length;
      ps.forEach((p, i) => {
        const x = M + i * (cw + gap);
        s.addShape(pptx.ShapeType.rect, { x, y: 1.95, w: cw, h: 4.8, fill: { color: "F6F7F9" }, line: { color: C.line } });
        s.addText(clip(p.name, 34), { x: x + 0.2, y: 2.05, w: cw - 0.4, h: 0.5, fontFace: FONT, fontSize: 17, bold: true, color: col, margin: 0 });
        s.addText(clip(p.snapshot, 130), { x: x + 0.2, y: 2.6, w: cw - 0.4, h: 0.95, fontFace: FONT, fontSize: 11.5, color: C.ink, italic: true, valign: "top", margin: 0 });
        const parts: [string, string][] = [["Needs", p.needs], ["Barriers", p.barriers], ["Media diet", p.mediaDiet]];
        parts.forEach(([k, v], j) => {
          const y = 3.65 + j * 1.0;
          s.addText(k.toUpperCase(), { x: x + 0.2, y, w: cw - 0.4, h: 0.25, fontFace: FONT, fontSize: 9, bold: true, color: C.muted, charSpacing: 1, margin: 0 });
          s.addText(clip(v, 120), { x: x + 0.2, y: y + 0.27, w: cw - 0.4, h: 0.7, fontFace: FONT, fontSize: 11, color: C.ink, valign: "top", margin: 0 });
        });
      });
    }

    if (sec.key === "culture" && deck.moments.length) {
      const s = content("Culture · moments that matter", "When the brand can show up", col);
      const head = ["Moment", "When", "Why it matters"].map((t) => ({
        text: t, options: { bold: true, color: C.paper, fill: { color: col }, fontSize: 12 },
      }));
      const rows = deck.moments.slice(0, 6).map((m) => [
        { text: clip(m.moment, 45), options: { bold: true, fontSize: 12 } },
        { text: clip(m.when, 30), options: { fontSize: 12 } },
        { text: clip(m.why, 110), options: { fontSize: 12 } },
      ]);
      s.addTable([head, ...rows], {
        x: M, y: 1.95, w: W - 2 * M, colW: [3.0, 2.2, W - 2 * M - 5.2], fontFace: FONT, color: C.ink,
        border: { type: "solid", color: C.line, pt: 0.75 }, margin: 0.08, valign: "middle",
      });
    }
  }

  // 6. Insights
  if (deck.insights.length) {
    {
      const s = pptx.addSlide();
      s.background = { color: C.insights };
      s.addText("INSIGHTS", { x: 1, y: 2.3, w: 11, h: 0.6, fontFace: FONT, fontSize: 16, bold: true, color: C.paper, charSpacing: 4, margin: 0 });
      s.addText("From research to revealing truths", {
        x: 1, y: 3.0, w: 11.3, h: 1.2, fontFace: FONT, fontSize: 34, bold: true, color: C.paper, margin: 0,
      });
      s.addText("Human Truth  →  Tension  →  Insight  →  Opportunity", {
        x: 1, y: 4.3, w: 11, h: 0.5, fontFace: FONT, fontSize: 16, color: C.paper, margin: 0,
      });
    }

    deck.insights.slice(0, 5).forEach((ins, i) => {
      const s = content(`Insight ${i + 1}`, ins.name, C.insights);
      const steps: [string, string, string][] = [
        ["Human truth", ins.humanTruth, "F6F7F9"],
        ["Tension", ins.tension, "F6F7F9"],
        ["Insight", `“${ins.insight.replace(/^["“]|["”]$/g, "")}”`, C.insights],
        ["Opportunity", ins.opportunity, C.ink],
      ];
      const gap = 0.3;
      const bw = (W - 2 * M - gap * 3) / 4;
      steps.forEach(([k, v, fill], j) => {
        const x = M + j * (bw + gap);
        const dark = fill !== "F6F7F9";
        s.addShape(pptx.ShapeType.rect, { x, y: 1.95, w: bw, h: 3.85, fill: { color: fill }, line: { color: dark ? fill : C.line } });
        s.addText(k.toUpperCase(), {
          x: x + 0.2, y: 2.1, w: bw - 0.4, h: 0.35, fontFace: FONT, fontSize: 10, bold: true, color: dark ? C.paper : C.muted, charSpacing: 2, margin: 0,
        });
        s.addText(clip(v, 180), {
          x: x + 0.2, y: 2.55, w: bw - 0.4, h: 3.1, fontFace: FONT, fontSize: k === "Insight" ? 16 : 13.5, bold: k === "Insight",
          italic: k === "Insight", color: dark ? C.paper : C.ink, valign: "top", margin: 0,
        });
        if (j < 3) s.addText("→", { x: x + bw, y: 3.6, w: gap, h: 0.4, fontFace: FONT, fontSize: 16, color: C.muted, align: "center", margin: 0 });
      });
      s.addText(`Built on: ${clip(ins.builtOn, 160)}`, {
        x: M, y: 6.0, w: W - 2 * M, h: 0.4, fontFace: FONT, fontSize: 10.5, color: C.muted, italic: true, margin: 0,
      });
    });
  }

  // 7. So what
  {
    const s = content("So what", `What this means for ${brief.brand}`, C.accent);
    s.addShape(pptx.ShapeType.rect, { x: M, y: 1.95, w: 6.0, h: 4.75, fill: { color: C.ink }, line: { color: C.ink } });
    s.addText("LEAD INSIGHT", { x: M + 0.3, y: 2.15, w: 5.4, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: C.accent, charSpacing: 2, margin: 0 });
    s.addText(clip(deck.soWhat.leadInsight, 200), {
      x: M + 0.3, y: 2.5, w: 5.4, h: 1.8, fontFace: FONT, fontSize: 15, color: C.paper, valign: "top", margin: 0,
    });
    s.addText("STRATEGIC DIRECTION", { x: M + 0.3, y: 4.4, w: 5.4, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: C.accent, charSpacing: 2, margin: 0 });
    s.addText(clip(deck.soWhat.direction, 220), {
      x: M + 0.3, y: 4.75, w: 5.4, h: 1.8, fontFace: FONT, fontSize: 14, bold: true, color: C.paper, valign: "top", margin: 0,
    });
    s.addText("IMPLICATIONS FOR ACTIVATION", {
      x: M + 6.4, y: 2.0, w: 6, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: C.muted, charSpacing: 2, margin: 0,
    });
    s.addText(bullets(deck.soWhat.activation.slice(0, 5).map((t) => clip(t, 140)), 14), {
      x: M + 6.4, y: 2.4, w: W - 2 * M - 6.4, h: 4.3, fontFace: FONT, color: C.ink, valign: "top",
    });
  }

  // 8. Data gaps
  if (deck.dataGaps.length) {
    const s = content("Data gaps & next steps", "What to validate before we brief creative", C.muted);
    s.addText(bullets(deck.dataGaps.slice(0, 6).map((t) => clip(t, 140)), 15), {
      x: M, y: 1.95, w: W - 2 * M, h: 4.7, fontFace: FONT, color: C.ink, valign: "top",
    });
  }

  // 9. Sources
  const perSlide = 22;
  for (let i = 0; i < Math.min(sources.length, perSlide * 3); i += perSlide) {
    const s = content("Sources", i === 0 ? "Where the evidence comes from" : "Sources (continued)", C.muted);
    const chunk = sources.slice(i, i + perSlide);
    const half = Math.ceil(chunk.length / 2);
    [chunk.slice(0, half), chunk.slice(half)].forEach((col, j) => {
      if (!col.length) return;
      s.addText(
        col.map((src, k) => ({
          text: `${i + j * half + k + 1}. ${clip(src.title, 70)}`,
          options: { hyperlink: { url: src.url }, breakLine: true, paraSpaceAfter: 4 },
        })),
        { x: M + j * 6.1, y: 1.9, w: 5.9, h: 4.9, fontFace: FONT, fontSize: 9.5, color: C.category, valign: "top" },
      );
    });
  }

  const out = await pptx.write({ outputType: "nodebuffer" });
  return out as Buffer;
}
