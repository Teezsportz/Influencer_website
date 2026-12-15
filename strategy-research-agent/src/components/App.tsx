"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { brand, hex } from "@/config/brand";
import { emptyStages, loadProjects, saveProjects, uid } from "@/lib/storage";
import { streamResearch } from "@/lib/streamClient";
import type { Brief, ChatMessage, Project, Source, StageKey, StreamEvent } from "@/lib/types";
import { STAGES } from "@/lib/types";
import BriefForm from "./BriefForm";
import { ActivityLog, Markdown, Sources, Spinner, StageTracker, stageColor } from "./ui";

const ORDER = STAGES.map((s) => s.key);

function findingsOf(p: Project): Partial<Record<StageKey, string>> {
  const f: Partial<Record<StageKey, string>> = {};
  for (const k of ORDER) if (p.stages[k].content.trim()) f[k] = p.stages[k].content;
  return f;
}

function allSources(p: Project): Source[] {
  const seen = new Map<string, Source>();
  for (const k of ORDER) for (const s of p.stages[k].sources) seen.set(s.url, s);
  for (const m of p.chat) for (const s of m.sources ?? []) seen.set(s.url, s);
  return [...seen.values()];
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "stages" | "chat" | "deck">(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const projectsRef = useRef<Project[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  useEffect(() => {
    const list = loadProjects();
    setProjects(list);
    projectsRef.current = list;
    if (list[0]) setActiveId(list[0].id);
  }, []);

  /** Update one project; persists to localStorage. */
  const update = useCallback((id: string, fn: (p: Project) => Project) => {
    const next = projectsRef.current.map((p) => (p.id === id ? { ...fn(p), updatedAt: Date.now() } : p));
    projectsRef.current = next;
    setProjects(next);
    saveProjects(next);
  }, []);

  const active = projects.find((p) => p.id === activeId) ?? null;

  // Keep the view pinned to the bottom while streaming, unless the user scrolled up.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [projects]);

  /** Run one stage, streaming into project state. Returns true if it finished cleanly. */
  const runStage = async (id: string, key: StageKey, signal: AbortSignal): Promise<boolean> => {
    const p = projectsRef.current.find((x) => x.id === id);
    if (!p) return false;
    update(id, (q) => ({
      ...q,
      stages: { ...q.stages, [key]: { status: "running", content: "", sources: [], activity: [] } },
    }));
    let ok = true;
    const onEvent = (e: StreamEvent) =>
      update(id, (q) => {
        const s = { ...q.stages[key] };
        if (e.type === "text") s.content += e.text;
        else if (e.type === "activity") s.activity = [...s.activity, e.text];
        else if (e.type === "sources") s.sources = e.sources;
        else if (e.type === "error") {
          ok = false;
          s.status = "error";
          s.error = e.message;
        } else if (e.type === "done" && s.status !== "error") {
          s.status = "done";
          s.updatedAt = Date.now();
        }
        return { ...q, stages: { ...q.stages, [key]: s } };
      });
    try {
      await streamResearch({ mode: "stage", brief: p.brief, stage: key, findings: findingsOf(p) }, onEvent, signal);
    } catch (err) {
      if (!signal.aborted) onEvent({ type: "error", message: err instanceof Error ? err.message : "Network error" });
    }
    if (signal.aborted) {
      update(id, (q) => ({
        ...q,
        stages: { ...q.stages, [key]: { ...q.stages[key], status: q.stages[key].content ? "error" : "idle", error: "Stopped" } },
      }));
      return false;
    }
    return ok && projectsRef.current.find((x) => x.id === id)?.stages[key].status === "done";
  };

  /** Run the remaining stages in order (or one stage, when `only` is set). */
  const runStages = async (id: string, only?: StageKey) => {
    if (busy) return;
    const ac = new AbortController();
    abortRef.current = ac;
    setBusy("stages");
    stickToBottom.current = true;
    try {
      const p = projectsRef.current.find((x) => x.id === id)!;
      const queue = only ? [only] : ORDER.filter((k) => p.stages[k].status !== "done");
      for (const k of queue) {
        const ok = await runStage(id, k, ac.signal);
        if (!ok) break;
      }
    } finally {
      setBusy(null);
      abortRef.current = null;
    }
  };

  const createProject = (brief: Brief) => {
    const p: Project = {
      id: uid(),
      title: `${brief.brand} · ${brief.category}`,
      brief,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      stages: emptyStages(),
      chat: [],
    };
    const next = [p, ...projectsRef.current];
    projectsRef.current = next;
    setProjects(next);
    saveProjects(next);
    setActiveId(p.id);
    setSidebarOpen(false);
    void runStages(p.id);
  };

  const sendChat = async () => {
    const text = draft.trim();
    if (!text || !active || busy) return;
    setDraft("");
    const id = active.id;
    const userMsg: ChatMessage = { id: uid(), role: "user", content: text };
    const botMsg: ChatMessage = { id: uid(), role: "assistant", content: "", sources: [], activity: [], pending: true };
    update(id, (q) => ({ ...q, chat: [...q.chat, userMsg, botMsg] }));
    const ac = new AbortController();
    abortRef.current = ac;
    setBusy("chat");
    stickToBottom.current = true;
    const p = projectsRef.current.find((x) => x.id === id)!;
    const history = p.chat
      .filter((m) => m.id !== botMsg.id && m.content.trim() && !m.error)
      .map((m) => ({ role: m.role, content: m.content }));
    const patch = (fn: (m: ChatMessage) => ChatMessage) =>
      update(id, (q) => ({ ...q, chat: q.chat.map((m) => (m.id === botMsg.id ? fn(m) : m)) }));
    try {
      await streamResearch(
        { mode: "chat", brief: p.brief, findings: findingsOf(p), chat: history },
        (e) =>
          patch((m) => {
            if (e.type === "text") return { ...m, content: m.content + e.text };
            if (e.type === "activity") return { ...m, activity: [...(m.activity ?? []), e.text] };
            if (e.type === "sources") return { ...m, sources: e.sources };
            if (e.type === "error") return { ...m, error: e.message, pending: false };
            return { ...m, pending: false };
          }),
        ac.signal,
      );
    } catch (err) {
      if (!ac.signal.aborted) patch((m) => ({ ...m, error: err instanceof Error ? err.message : "Network error" }));
    } finally {
      patch((m) => ({ ...m, pending: false }));
      setBusy(null);
      abortRef.current = null;
    }
  };

  const exportDeck = async () => {
    if (!active || busy) return;
    setBusy("deck");
    setNotice("Building your deck: distilling the research into slides (about a minute)…");
    try {
      const res = await fetch("/api/deck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: active.brief, findings: findingsOf(active), sources: allSources(active) }),
      });
      if (!res.ok) throw new Error((await res.text()) || `Export failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${active.brief.brand} 4C Research.pptx`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice("Deck downloaded. Open it in PowerPoint, Keynote or Google Slides to edit.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Export failed");
    } finally {
      setBusy(null);
    }
  };

  const stop = () => abortRef.current?.abort();

  const remove = (id: string) => {
    if (!confirm("Delete this research project? This cannot be undone.")) return;
    const next = projectsRef.current.filter((p) => p.id !== id);
    projectsRef.current = next;
    setProjects(next);
    saveProjects(next);
    if (activeId === id) setActiveId(next[0]?.id ?? null);
  };

  const pickStage = (k: StageKey) => document.getElementById(`stage-${k}`)?.scrollIntoView({ behavior: "smooth" });

  const pending = active ? ORDER.filter((k) => active.stages[k].status !== "done") : [];
  const anyDone = active ? ORDER.some((k) => active.stages[k].status === "done") : false;

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`${sidebarOpen ? "flex" : "hidden"} fixed inset-y-0 left-0 z-20 w-72 flex-col text-gray-200 md:static md:flex`}
        style={{ background: hex(brand.colors.ink) }}
      >
        <div className="px-4 pt-5 pb-3">
          <p className="text-sm font-bold text-white">{brand.appName}</p>
          <p className="text-xs text-gray-400">{brand.tagline}</p>
        </div>
        <div className="px-3">
          <button
            onClick={() => {
              setActiveId(null);
              setSidebarOpen(false);
            }}
            className="w-full rounded-lg border border-white/15 px-3 py-2 text-left text-sm hover:bg-white/10"
          >
            ＋ New research
          </button>
        </div>
        <nav className="mt-4 flex-1 overflow-y-auto px-2 pb-4">
          {projects.length > 0 && <p className="px-2 pb-1 text-[11px] uppercase tracking-wider text-gray-500">Projects</p>}
          {projects.map((p) => {
            const done = ORDER.filter((k) => p.stages[k].status === "done").length;
            return (
              <div
                key={p.id}
                className={`group flex items-center rounded-lg ${p.id === activeId ? "bg-white/10" : "hover:bg-white/5"}`}
              >
                <button
                  onClick={() => {
                    setActiveId(p.id);
                    setSidebarOpen(false);
                  }}
                  className="min-w-0 flex-1 px-3 py-2 text-left"
                >
                  <p className="truncate text-sm">{p.title}</p>
                  <p className="text-[11px] text-gray-500">
                    {p.brief.market} · {done}/5 stages
                  </p>
                </button>
                <button
                  onClick={() => remove(p.id)}
                  className="mr-2 hidden px-1 text-gray-500 hover:text-red-400 group-hover:block"
                  title="Delete"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </nav>
        <p className="px-4 pb-4 text-[11px] text-gray-500">Projects are saved in this browser only.</p>
      </aside>
      {sidebarOpen && <div className="fixed inset-0 z-10 bg-black/40 md:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3">
          <button className="md:hidden" onClick={() => setSidebarOpen(true)} aria-label="Menu">☰</button>
          {active ? (
            <>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{active.title}</p>
                <p className="text-xs text-gray-500">{active.brief.market}</p>
              </div>
              <div className="mx-auto hidden lg:block">
                <StageTracker stages={active.stages} onPick={pickStage} />
              </div>
              <button
                onClick={exportDeck}
                disabled={!anyDone || !!busy}
                className="ml-auto shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-white disabled:opacity-40 lg:ml-0"
                style={{ background: hex(brand.colors.accent) }}
                title={anyDone ? "Export the research as an editable PowerPoint deck" : "Run some research first"}
              >
                {busy === "deck" ? <>Building <Spinner /></> : "⬇ Export deck"}
              </button>
            </>
          ) : (
            <p className="text-sm font-semibold">New research</p>
          )}
        </header>

        {notice && (
          <div className="flex items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
            <span className="flex-1">{notice}</span>
            <button onClick={() => setNotice(null)}>✕</button>
          </div>
        )}

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto"
          onScroll={(e) => {
            const el = e.currentTarget;
            stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
        >
          {!active ? (
            <BriefForm onSubmit={createProject} />
          ) : (
            <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
              {/* Brief */}
              <div className="ml-auto max-w-2xl rounded-2xl bg-gray-900 px-5 py-4 text-sm text-white">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-gray-400">Brief</p>
                <p>
                  <b>{active.brief.brand}</b> · {active.brief.category} · {active.brief.market}
                </p>
                <p className="mt-1 text-gray-300">{active.brief.objective}</p>
                {active.brief.audience && <p className="mt-1 text-gray-400">Audience: {active.brief.audience}</p>}
                {active.brief.competitors && <p className="text-gray-400">Competitors: {active.brief.competitors}</p>}
                {active.brief.context && <p className="text-gray-400">Context: {active.brief.context}</p>}
              </div>

              {/* 4C stages + insights */}
              {STAGES.filter((s) => active.stages[s.key].status !== "idle").map((s) => {
                const st = active.stages[s.key];
                return (
                  <section key={s.key} id={`stage-${s.key}`} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="mb-3 flex items-center gap-2">
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-white" style={{ background: stageColor(s.key) }}>
                        {s.label}
                      </span>
                      {st.status === "running" && <span className="text-xs text-gray-500">researching…</span>}
                      <div className="ml-auto flex gap-3 text-xs text-gray-500">
                        {st.content && st.status !== "running" && (
                          <button className="hover:text-gray-900" onClick={() => navigator.clipboard.writeText(st.content)}>
                            Copy
                          </button>
                        )}
                        {st.status !== "running" && (
                          <button className="hover:text-gray-900 disabled:opacity-40" disabled={!!busy} onClick={() => runStages(active.id, s.key)}>
                            ↻ Re-run
                          </button>
                        )}
                      </div>
                    </div>
                    {st.content ? <Markdown text={st.content} /> : null}
                    {st.status === "error" && (
                      <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                        {st.error === "Stopped" ? "Stopped before this stage finished." : st.error}
                      </p>
                    )}
                    <div className="mt-4 space-y-2 border-t border-gray-100 pt-3">
                      <ActivityLog items={st.activity} live={st.status === "running"} />
                      <Sources sources={st.sources} />
                    </div>
                  </section>
                );
              })}

              {/* Continue / stop controls for the 4C run */}
              {busy !== "stages" && pending.length > 0 && (
                <div className="rounded-2xl border border-dashed border-gray-300 p-4 text-sm">
                  <p className="text-gray-600">
                    Next up: <b>{STAGES.find((s) => s.key === pending[0])!.label}</b>
                    {pending.length > 1 && <> and {pending.length - 1} more stage{pending.length > 2 ? "s" : ""}</>}.
                  </p>
                  <button
                    disabled={!!busy}
                    onClick={() => runStages(active.id)}
                    className="mt-2 rounded-lg px-4 py-2 font-semibold text-white disabled:opacity-40"
                    style={{ background: hex(brand.colors.ink) }}
                  >
                    {anyDone ? "Continue research →" : "Start research →"}
                  </button>
                </div>
              )}

              {/* Follow-up chat */}
              {active.chat.map((m) =>
                m.role === "user" ? (
                  <div key={m.id} className="ml-auto max-w-2xl whitespace-pre-wrap rounded-2xl bg-gray-900 px-4 py-3 text-sm text-white">
                    {m.content}
                  </div>
                ) : (
                  <div key={m.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    {m.content && <Markdown text={m.content} />}
                    {m.error && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{m.error}</p>}
                    <div className="mt-3 space-y-2">
                      <ActivityLog items={m.activity ?? []} live={!!m.pending} />
                      <Sources sources={m.sources ?? []} />
                    </div>
                  </div>
                ),
              )}
            </div>
          )}
        </div>

        {/* Composer */}
        {active && (
          <div className="border-t border-gray-200 bg-white px-4 py-3">
            <div className="mx-auto flex max-w-4xl items-end gap-2">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendChat();
                  }
                }}
                rows={1}
                placeholder={
                  busy === "stages"
                    ? "Research is running… you can ask follow-ups when it finishes"
                    : "Ask a follow-up: dig deeper into a competitor, sharpen insight 2, find Gen Z TikTok trends…"
                }
                disabled={busy === "stages"}
                className="max-h-40 min-h-[44px] flex-1 resize-none rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-gray-900 disabled:bg-gray-50"
              />
              {busy === "stages" || busy === "chat" ? (
                <button onClick={stop} className="h-11 rounded-xl border border-gray-300 px-4 text-sm font-semibold hover:bg-gray-50">
                  ■ Stop
                </button>
              ) : (
                <button
                  onClick={() => void sendChat()}
                  disabled={!draft.trim() || !!busy}
                  className="h-11 rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-40"
                  style={{ background: hex(brand.colors.ink) }}
                >
                  Send
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
