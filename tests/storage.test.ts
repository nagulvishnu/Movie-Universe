import test from "node:test";
import assert from "node:assert/strict";
import { completedEntry, progressEntry, normalizePrefs, normalizeBookmarks, normalizeHistory, DEFAULT_PREFS } from "../src/lib/storage-validation";

test("malformed preferences fall back safely and volumes are clamped", () => {
  for (const value of [null, [], "invalid", 12]) assert.deepEqual(normalizePrefs(value), DEFAULT_PREFS);
  assert.deepEqual(normalizePrefs({ soundEnabled: "yes", quality: "ultra", reducedMotion: "bad", volume: Infinity }), DEFAULT_PREFS);
  assert.equal(normalizePrefs({ volume: 4 }).volume, 1);
  assert.equal(normalizePrefs({ volume: -2 }).volume, 0);
});

test("bookmarks reject incorrect shapes, invalid IDs and duplicates", () => {
  assert.deepEqual(normalizeBookmarks({ ids: "not-an-array" }), { ids: [] });
  assert.deepEqual(normalizeBookmarks({ ids: ["film", "film", null, 3, "../other", "__proto__", "two-survivors"] }), { ids: ["film", "two-survivors"] });
});

test("history rejects invalid entries and clamps stored positions", () => {
  assert.deepEqual(normalizeHistory({ film: null, bad: { lastOpened: "yesterday" } }), {});
  assert.deepEqual(normalizeHistory({ film: { lastOpened: 10, opens: -4, position: 500, duration: 120, completed: "yes" } }), {
    film: { lastOpened: 10, opens: 1, position: 120, duration: 120 },
  });
});

test("progress rejects non-finite timelines and clamps both ends", () => {
  for (const [position, duration] of [[NaN, 100], [10, Infinity], [10, 0]]) assert.equal(progressEntry(undefined, position, duration, 1000), null);
  assert.equal(progressEntry(undefined, -10, 100, 1000)?.position, 0);
  assert.equal(progressEntry(undefined, 120, 100, 1000)?.position, 100);
  assert.equal(progressEntry(undefined, 120, 100, 1000)?.completed, true);
});

test("legacy completion preserves duration instead of replacing it with 1 second", () => {
  const previous = { lastOpened: 10, opens: 2, position: 100, duration: 1800 };
  assert.deepEqual(completedEntry(previous, undefined, 20), { ...previous, position: 1800, completed: true });
  assert.equal(completedEntry(previous, NaN, 20).duration, 1800);
  assert.equal(completedEntry(previous, 1900, 20).duration, 1900);
});

test("completion without a known timeline does not invent progress", () => {
  assert.deepEqual(completedEntry(undefined, undefined, 20), { lastOpened: 20, opens: 1, completed: true });
});
