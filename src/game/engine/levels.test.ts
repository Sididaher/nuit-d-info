import { describe, expect, it } from "vitest";
import { FINAL_LEVEL, LEVELS, levelOf, logForType, nextLevel } from "./levels";
import { MOUSE_SENSITIVITY, lockedMove } from "./core/input";
import { isMuted, setMuted } from "./audio/synth";

describe("levels", () => {
  it("has 3 scanned levels + the final boss", () => {
    expect(LEVELS).toHaveLength(4);
    expect(FINAL_LEVEL).toBe(4);
  });
  it("uses data-level first, then puts interactive elements in level 2", () => {
    expect(levelOf("text", "3")).toBe(3);
    expect(levelOf("boss", "2")).toBe(2);
    expect(levelOf("button")).toBe(2);
    expect(levelOf("link")).toBe(2);
    expect(levelOf("heading")).toBe(1);
    expect(levelOf("text", "9")).toBe(1); // invalid → default
    expect(levelOf("text", "4")).toBe(1); // 4 is reserved for the final boss
  });
  it("finds the next waiting level and skips empty ones", () => {
    expect(nextLevel([3, 2, 3], 1)).toBe(2);
    expect(nextLevel([3], 1)).toBe(3);
    expect(nextLevel([], 3)).toBeNull();
    expect(nextLevel([1], 2)).toBeNull();
  });
  it("logs notable elements but not paragraphs", () => {
    expect(logForType("heading", "H1")).toBe("Titre démoli <h1>");
    expect(logForType("text", "P")).toBeNull();
  });
});

describe("mouse capture", () => {
  it("moves faster than the raw mouse and stays on screen", () => {
    expect(lockedMove(500, 10, 1000)).toBeCloseTo(500 + 10 * MOUSE_SENSITIVITY);
    expect(MOUSE_SENSITIVITY).toBeGreaterThan(1);
    expect(lockedMove(990, 50, 1000)).toBe(1000);
    expect(lockedMove(5, -50, 1000)).toBe(0);
  });
});

describe("sound", () => {
  it("remembers the mute choice", () => {
    const store = new Map<string, string>();
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
    };
    setMuted(true);
    expect(isMuted()).toBe(true);
    expect(store.get("casse-site:muted")).toBe("1");
    setMuted(false);
    expect(isMuted()).toBe(false);
  });
});
