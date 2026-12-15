import type { Project, StageKey, StageResult } from "./types";
import { STAGES } from "./types";

const KEY = "strategy-lab.projects.v1";

export function emptyStages(): Record<StageKey, StageResult> {
  return Object.fromEntries(
    STAGES.map((s) => [s.key, { status: "idle", content: "", sources: [], activity: [] } satisfies StageResult]),
  ) as unknown as Record<StageKey, StageResult>;
}

export function loadProjects(): Project[] {
  if (typeof window === "undefined") return [];
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]") as Project[];
    // A run interrupted by a page reload can't resume its stream; mark it as stopped.
    for (const p of list) {
      for (const s of Object.values(p.stages)) if (s.status === "running") s.status = s.content ? "error" : "idle";
      p.chat = p.chat.filter((m) => !m.pending || m.content);
      for (const m of p.chat) m.pending = false;
    }
    return list;
  } catch {
    return [];
  }
}

export function saveProjects(list: Project[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage full or unavailable; keep working in memory */
  }
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
