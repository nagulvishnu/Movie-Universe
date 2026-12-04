/** Runtime validation for untrusted persisted browser state. */
export type Prefs = {
  introSeen: boolean;
  soundEnabled: boolean;
  volume: number;
  reducedMotion: "system" | "on" | "off";
  quality: "auto" | "low" | "high";
};
export const DEFAULT_PREFS: Prefs = {
  introSeen: false, soundEnabled: false, volume: 0.35, reducedMotion: "system", quality: "auto",
};
export type HistoryEntry = {
  lastOpened: number;
  opens: number;
  position?: number;
  duration?: number;
  completed?: boolean;
};
export type History = Record<string, HistoryEntry>;
const object = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const validId = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);

export function normalizePrefs(value: unknown): Prefs {
  const v = object(value);
  return {
    introSeen: v.introSeen === true,
    soundEnabled: v.soundEnabled === true,
    volume: finite(v.volume) ? Math.max(0, Math.min(1, v.volume)) : DEFAULT_PREFS.volume,
    reducedMotion: v.reducedMotion === "on" || v.reducedMotion === "off" ? v.reducedMotion : "system",
    quality: v.quality === "low" || v.quality === "high" ? v.quality : "auto",
  };
}

export function normalizeBookmarks(value: unknown): { ids: string[] } {
  const ids = object(value).ids;
  return { ids: Array.isArray(ids) ? [...new Set(ids.filter(validId))] : [] };
}

export function normalizeHistory(value: unknown): History {
  const result: History = {};
  for (const [id, raw] of Object.entries(object(value))) {
    if (!validId(id)) continue;
    const v = object(raw);
    if (!finite(v.lastOpened) || v.lastOpened < 0) continue;
    const entry: HistoryEntry = {
      lastOpened: v.lastOpened,
      opens: finite(v.opens) ? Math.max(1, Math.floor(v.opens)) : 1,
    };
    if (finite(v.duration) && v.duration > 0 && finite(v.position)) {
      entry.duration = v.duration;
      entry.position = Math.max(0, Math.min(v.duration, v.position));
    }
    if (typeof v.completed === "boolean") entry.completed = v.completed;
    result[id] = entry;
  }
  return result;
}

export function progressEntry(previous: HistoryEntry | undefined, position: number, duration: number, now: number): HistoryEntry | null {
  if (!finite(position) || !finite(duration) || duration <= 0) return null;
  const clamped = Math.max(0, Math.min(position, duration));
  return {
    ...previous, lastOpened: previous?.lastOpened ?? now, opens: previous?.opens ?? 1,
    position: clamped, duration, completed: clamped / duration > 0.98,
  };
}

/** Older movies may omit duration. Never replace a real timeline with a fake one. */
export function completedEntry(previous: HistoryEntry | undefined, duration: unknown, now: number): HistoryEntry {
  const total = finite(duration) && duration > 0 ? duration : previous?.duration;
  return {
    ...previous, lastOpened: previous?.lastOpened ?? now, opens: previous?.opens ?? 1, completed: true,
    ...(total ? { position: total, duration: total } : {}),
  };
}
