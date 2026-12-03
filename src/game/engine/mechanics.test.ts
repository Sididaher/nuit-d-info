import { describe, expect, it } from "vitest";
import { POWERUPS, makeCapsule, overlaps, pickPowerUp } from "./powerups/powerups";
import { flee, type GameCtx } from "./bricks/behaviors";
import type { Ball, Brick } from "./types";

describe("pickPowerUp", () => {
  it("never returns a malus when bonusOnly", () => {
    for (let i = 0; i < 200; i++) {
      expect(POWERUPS[pickPowerUp(Math.random, true)].kind).toBe("bonus");
    }
  });

  it("covers every power-up across the random range", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 100; i++) seen.add(pickPowerUp(() => i / 100));
    expect(seen.size).toBe(Object.keys(POWERUPS).length);
  });
});

describe("capsules", () => {
  it("is centred on the drop point and detected by overlap", () => {
    const c = makeCapsule("important", 200, 100);
    expect(c.x + c.w / 2).toBeCloseTo(200);
    expect(overlaps(c, { x: 150, y: 110, w: 100, h: 12 })).toBe(true);
    expect(overlaps(c, { x: 400, y: 110, w: 100, h: 12 })).toBe(false);
  });
});

describe("flee", () => {
  const makeBrick = (): Brick => ({
    id: 1,
    el: { style: {} } as unknown as HTMLElement,
    rect: { x: 300, y: 100, w: 80, h: 30 },
    type: "button", hp: 1, maxHp: 1, points: 30, alive: true, color: "#000", data: {},
  });
  const ctx = (balls: Ball[]): GameCtx => ({
    balls: () => balls, viewportW: () => 1000,
    spawnBall: () => {}, burst: () => {}, letters: () => {}, shake: () => {},
  });

  it("moves away from a ball coming from the left, within its range", () => {
    const b = makeBrick();
    const ball: Ball = { x: 280, y: 120, vx: 0, vy: -500, r: 8, stuck: false };
    for (let i = 0; i < 240; i++) flee(b, 1 / 120, ctx([ball]));
    expect(b.data.dx).toBeGreaterThan(0);
    expect(b.data.dx).toBeLessThanOrEqual(96 + 1e-9); // range = 1.2 × width
    expect(b.el.style.translate).toContain("px");
  });

  it("stays inside the viewport", () => {
    const b = makeBrick();
    b.rect.x = 900;
    const ball: Ball = { x: 880, y: 120, vx: 0, vy: -500, r: 8, stuck: false };
    for (let i = 0; i < 240; i++) flee(b, 1 / 120, ctx([ball]));
    expect(b.rect.x + b.rect.w).toBeLessThanOrEqual(1000);
  });
});

import { TRAP_COOKIES, cookieSpots } from "./bricks/cookieTrap";

describe("« Tout accepter » trap", () => {
  it("drops the cookies above the banner, inside the playfield", () => {
    const bounds = { w: 800, minY: 70, maxBottom: 500 };
    const spots = cookieSpots({ x: 40, y: 520, w: 720, h: 80 }, TRAP_COOKIES, bounds, () => 0.5);
    expect(spots).toHaveLength(TRAP_COOKIES);
    for (const [x, y] of spots) {
      expect(x).toBeGreaterThanOrEqual(8);
      expect(x).toBeLessThanOrEqual(800 - 38 - 8);
      expect(y).toBeGreaterThanOrEqual(70);
      expect(y).toBeLessThanOrEqual(500 - 38);
    }
  });
});
