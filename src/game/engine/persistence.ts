// High score in localStorage. Storage can be missing or throw (private mode…): always guarded.
const KEY = "casse-site:best";

export function loadBest(): number {
  try {
    return Number(window.localStorage.getItem(KEY)) || 0;
  } catch {
    return 0;
  }
}

/** Saves `score` if it beats the record. Returns the (new) best and whether it is a record. */
export function saveBest(score: number): { best: number; record: boolean } {
  const prev = loadBest();
  if (score <= prev) return { best: prev, record: false };
  try {
    window.localStorage.setItem(KEY, String(score));
  } catch {
    /* ignore */
  }
  return { best: score, record: true };
}
