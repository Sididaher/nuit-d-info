import { describe, expect, it, beforeEach } from "vitest";
import { HYDRA_LEVELS, HYDRA_MAX_DEPTH, HYDRA_TOTAL, childCenters } from "./bosses/confirmHydra";
import { REWIND_BUDGET, rewindInterval } from "./story/rewind";
import { loadBest, saveBest } from "./persistence";

describe("final boss hydra", () => {
  it("has 1 + 2 + 4 dialogs, each level smaller", () => {
    expect(HYDRA_TOTAL).toBe(7);
    expect(HYDRA_MAX_DEPTH).toBe(2);
    for (let i = 1; i < HYDRA_LEVELS.length; i++) expect(HYDRA_LEVELS[i].w).toBeLessThan(HYDRA_LEVELS[i - 1].w);
  });
  it("children appear on both sides of the parent", () => {
    const [[lx], [rx]] = childCenters({ x: 100, y: 100, w: 300, h: 150 });
    expect(lx).toBeLessThan(250);
    expect(rx).toBeGreaterThan(250);
  });
});

describe("rewind timing", () => {
  it("stays within the budget for many elements and is capped for few", () => {
    expect(rewindInterval(1)).toBe(0);
    expect(rewindInterval(5)).toBe(140);
    expect(rewindInterval(200) * 200).toBeLessThanOrEqual(REWIND_BUDGET);
  });
});

describe("high score", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
    };
  });
  it("saves only a better score", () => {
    expect(saveBest(500)).toEqual({ best: 500, record: true });
    expect(saveBest(300)).toEqual({ best: 500, record: false });
    expect(loadBest()).toBe(500);
  });
  it("survives a missing storage", () => {
    (globalThis as unknown as { window: unknown }).window = {};
    expect(saveBest(10)).toEqual({ best: 10, record: true });
  });
});
