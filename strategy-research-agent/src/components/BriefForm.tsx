"use client";

import { useState } from "react";
import { brand, hex } from "@/config/brand";
import type { Brief } from "@/lib/types";
import { STAGES } from "@/lib/types";
import { stageColor } from "./ui";

const EXAMPLE: Brief = {
  brand: "Indomie",
  category: "Instant noodles",
  market: "Nigeria",
  objective: "Defend market leadership and grow consumption among Gen Z (18–24) as cheaper rivals gain share",
  audience: "Urban and peri-urban Gen Z, students and young workers",
  competitors: "Golden Penny Noodles, Mimee, Supreme, Chikki",
  context: "Cost-of-living pressure is pushing consumers to smaller packs and cheaper brands",
};

const field =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900";

export default function BriefForm({ onSubmit }: { onSubmit: (b: Brief) => void }) {
  const [b, setB] = useState<Brief>({ brand: "", category: "", market: "Nigeria", objective: "" });
  const set = (k: keyof Brief) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setB({ ...b, [k]: e.target.value });
  const ready = b.brand.trim() && b.category.trim() && b.objective.trim();

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <p className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: hex(brand.colors.accent) }}>
        {brand.appName} · {brand.tagline}
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">What are we researching?</h1>
      <p className="mt-2 text-gray-600">
        Give the agent a brief. It runs desk research through the 4Cs, then mines insights you can take into a strategy and
        export as a deck.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {STAGES.map((s) => (
          <span
            key={s.key}
            className="rounded-full px-3 py-1 text-xs font-medium text-white"
            style={{ background: stageColor(s.key) }}
            title={s.blurb}
          >
            {s.label}
          </span>
        ))}
      </div>

      <form
        className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) onSubmit({ ...b, market: b.market.trim() || "Nigeria" });
        }}
      >
        <label className="text-sm font-medium">
          Brand *
          <input className={`${field} mt-1`} value={b.brand} onChange={set("brand")} placeholder="e.g. Indomie" />
        </label>
        <label className="text-sm font-medium">
          Category *
          <input className={`${field} mt-1`} value={b.category} onChange={set("category")} placeholder="e.g. Instant noodles" />
        </label>
        <label className="text-sm font-medium">
          Market
          <input className={`${field} mt-1`} value={b.market} onChange={set("market")} placeholder="Nigeria" />
        </label>
        <label className="text-sm font-medium">
          Known competitors
          <input className={`${field} mt-1`} value={b.competitors ?? ""} onChange={set("competitors")} placeholder="Optional, comma-separated" />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Business / marketing objective *
          <textarea className={`${field} mt-1`} rows={2} value={b.objective} onChange={set("objective")} placeholder="What does the brand need to achieve?" />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Target audience
          <input className={`${field} mt-1`} value={b.audience ?? ""} onChange={set("audience")} placeholder="Optional: who do we think we're talking to?" />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Anything else the agent should know
          <textarea className={`${field} mt-1`} rows={2} value={b.context ?? ""} onChange={set("context")} placeholder="Optional: client background, hypotheses, budget level, launch timing…" />
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button
            type="submit"
            disabled={!ready}
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
            style={{ background: hex(brand.colors.ink) }}
          >
            Start 4C research →
          </button>
          <button type="button" onClick={() => setB(EXAMPLE)} className="text-sm text-gray-500 underline hover:text-gray-900">
            Fill an example brief
          </button>
        </div>
        <p className="text-xs text-gray-500 sm:col-span-2">
          A full run takes roughly 8–15 minutes: each stage runs live web searches. You can stop at any point and ask follow-ups.
        </p>
      </form>
    </div>
  );
}
