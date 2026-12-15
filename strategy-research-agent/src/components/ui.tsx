"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { brand, hex } from "@/config/brand";
import type { Source, StageKey, StageResult } from "@/lib/types";
import { STAGES } from "@/lib/types";

export const stageColor = (k: StageKey) => hex(brand.colors[k]);

export function Markdown({ text }: { text: string }) {
  return (
    <div className="prose prose-sm research max-w-none prose-headings:text-[color:var(--ink)] prose-strong:text-[color:var(--ink)] prose-a:text-blue-700">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{ a: (p) => <a {...p} target="_blank" rel="noreferrer" /> }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

export function Spinner() {
  return (
    <span className="inline-flex gap-0.5 align-middle">
      {[0, 1, 2].map((i) => (
        <span key={i} className="dot h-1.5 w-1.5 rounded-full bg-current" style={{ animationDelay: `${i * 0.2}s` }} />
      ))}
    </span>
  );
}

export function ActivityLog({ items, live }: { items: string[]; live: boolean }) {
  const [open, setOpen] = useState(false);
  if (!items.length) return live ? <p className="text-sm text-gray-500">Starting research <Spinner /></p> : null;
  const searches = items.filter((i) => i.startsWith("Searching:")).length;
  if (live) {
    return (
      <ul className="space-y-1 text-sm text-gray-500">
        {items.slice(-4).map((t, i, arr) => (
          <li key={items.length - arr.length + i} className="flex gap-2">
            <span>{t.startsWith("Searching:") ? "🔎" : "›"}</span>
            <span className="line-clamp-2">{t}</span>
          </li>
        ))}
        <li><Spinner /></li>
      </ul>
    );
  }
  return (
    <div className="text-xs text-gray-500">
      <button onClick={() => setOpen(!open)} className="hover:text-gray-800">
        {open ? "▾" : "▸"} {searches} web search{searches === 1 ? "" : "es"} · research log
      </button>
      {open && (
        <ul className="mt-2 space-y-1 border-l-2 border-gray-200 pl-3">
          {items.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      )}
    </div>
  );
}

export function Sources({ sources }: { sources: Source[] }) {
  const [open, setOpen] = useState(false);
  if (!sources.length) return null;
  return (
    <div className="text-xs text-gray-500">
      <button onClick={() => setOpen(!open)} className="hover:text-gray-800">
        {open ? "▾" : "▸"} {sources.length} source{sources.length === 1 ? "" : "s"} cited
      </button>
      {open && (
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          {sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline">{s.title}</a>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function StageTracker({
  stages,
  onPick,
}: {
  stages: Record<StageKey, StageResult>;
  onPick: (k: StageKey) => void;
}) {
  return (
    <ol className="flex flex-wrap items-center gap-1.5">
      {STAGES.map((s, i) => {
        const st = stages[s.key];
        const col = stageColor(s.key);
        const done = st.status === "done";
        const running = st.status === "running";
        return (
          <li key={s.key} className="flex items-center gap-1.5">
            <button
              onClick={() => onPick(s.key)}
              title={s.blurb}
              className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition"
              style={{
                borderColor: done || running ? col : "#e5e7eb",
                background: done ? col : "white",
                color: done ? "white" : running ? col : "#6b7280",
              }}
            >
              {done ? "✓" : running ? <Spinner /> : st.status === "error" ? "!" : i + 1}
              <span>{s.short}</span>
            </button>
            {i < STAGES.length - 1 && <span className="text-gray-300">→</span>}
          </li>
        );
      })}
    </ol>
  );
}
