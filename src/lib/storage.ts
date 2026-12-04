"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_PREFS, normalizePrefs, normalizeHistory, normalizeBookmarks, progressEntry, completedEntry, type Prefs, type History } from "./storage-validation";
export type { Prefs, History, HistoryEntry } from "./storage-validation";

// Tiny persistent stores backed by localStorage (no backend, no database).

type Store<T> = {
  get: () => T;
  set: (update: (prev: T) => T) => void;
  subscribe: (cb: () => void) => () => void;
  server: () => T;
};

function createStore<T extends object>(key: string, initial: T, persist = true, normalize: (value: unknown) => T = (value) => value as T): Store<T> {
  let cache: T = initial;
  let loaded = !persist;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        cache = normalize(parsed);
      }
    } catch {
      /* corrupted or blocked storage: keep defaults */
    }
  };

  if (persist && typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key !== key && e.key !== null) return;
      loaded = false;
      cache = initial;
      load();
      emit();
    });
  }

  return {
    get() {
      load();
      return cache;
    },
    set(update) {
      load();
      cache = normalize(update(cache));
      if (persist) {
        try {
          window.localStorage.setItem(key, JSON.stringify(cache));
        } catch {
          /* quota / private mode: state stays in memory */
        }
      }
      emit();
    },
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    server: () => initial,
  };
}

function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.server);
}

// ---------- preferences ----------

export const prefsStore = createStore<Prefs>("mu:prefs:v1", DEFAULT_PREFS, true, normalizePrefs);
export const usePrefs = () => useStore(prefsStore);
export const setPrefs = (patch: Partial<Prefs>) => prefsStore.set((p) => ({ ...p, ...patch }));

// ---------- watch history ----------

export const historyStore = createStore<History>("mu:history:v1", {}, true, normalizeHistory);
export const useHistory = () => useStore(historyStore);

export function recordOpen(id: string) {
  historyStore.set((h) => ({
    ...h,
    [id]: { ...h[id], lastOpened: Date.now(), opens: (h[id]?.opens ?? 0) + 1 },
  }));
}

export function recordProgress(id: string, position: number, duration: number, completed = false) {
  const entry = progressEntry(historyStore.get()[id], position, duration, Date.now());
  if (!entry) return;
  historyStore.set((h) => ({ ...h, [id]: { ...entry, completed: completed || entry.completed } }));
}

export function recordCompleted(id: string, duration?: number) {
  historyStore.set((h) => ({ ...h, [id]: completedEntry(h[id], duration, Date.now()) }));
}

export function removeFromHistory(id: string) {
  historyStore.set((h) => {
    const next = { ...h };
    delete next[id];
    return next;
  });
}

// ---------- bookmarks ----------

export const bookmarkStore = createStore<{ ids: string[] }>("mu:bookmarks:v1", { ids: [] }, true, normalizeBookmarks);
export const useBookmarks = () => useStore(bookmarkStore).ids;
export const toggleBookmark = (id: string) =>
  bookmarkStore.set((b) => ({ ids: b.ids.includes(id) ? b.ids.filter((x) => x !== id) : [...b.ids, id] }));

// ---------- session-only intro state ----------

export type IntroState = "pending" | "playing" | "done";
export const introStore = createStore<{ state: IntroState }>("mu:intro", { state: "pending" }, false);
export const useIntroState = () => useStore(introStore).state;
export const setIntroState = (state: IntroState) => introStore.set(() => ({ state }));

// ---------- motion preference ----------

const mq = () => (typeof window === "undefined" ? null : window.matchMedia("(prefers-reduced-motion: reduce)"));

function useSystemReduced(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = mq();
      m?.addEventListener("change", cb);
      return () => m?.removeEventListener("change", cb);
    },
    () => mq()?.matches ?? false,
    () => false,
  );
}

export function useReducedMotionPref(): boolean {
  const prefs = usePrefs();
  const system = useSystemReduced();
  return prefs.reducedMotion === "on" || (prefs.reducedMotion === "system" && system);
}
