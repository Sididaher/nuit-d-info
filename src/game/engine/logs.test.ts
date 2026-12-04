import { describe, expect, it } from "vitest";
import { logForType } from "./logs";
import { MOUSE_SENSITIVITY, lockedMove } from "./core/input";
import { isMuted, setMuted } from "./audio/synth";

describe("event console", () => {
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
