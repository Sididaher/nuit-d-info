import { describe, expect, it } from "vitest";
import { MAX_BOUNCE_ANGLE, paddleBounce, sanitizeVelocity, sweptCircleAABB } from "./collision";

const box = { x: 100, y: 100, w: 50, h: 20 };

describe("sweptCircleAABB", () => {
  it("hits the top face when moving down", () => {
    const h = sweptCircleAABB(125, 50, 0, 100, 5, box);
    expect(h).not.toBeNull();
    expect(h!.ny).toBe(-1);
    expect(h!.nx).toBe(0);
    expect(h!.t).toBeCloseTo(45 / 100);
  });

  it("hits the left face when moving right", () => {
    const h = sweptCircleAABB(50, 110, 100, 0, 5, box);
    expect(h!.nx).toBe(-1);
    expect(h!.t).toBeCloseTo(45 / 100);
  });

  it("does not tunnel through at very high speed", () => {
    const h = sweptCircleAABB(125, 0, 0, 10_000, 5, box);
    expect(h).not.toBeNull();
    expect(h!.ny).toBe(-1);
  });

  it("returns null when the path misses", () => {
    expect(sweptCircleAABB(10, 10, 0, 300, 5, box)).toBeNull();
  });

  it("returns null when the move stops before the box", () => {
    expect(sweptCircleAABB(125, 0, 0, 50, 5, box)).toBeNull();
  });

  it("ignores a circle already overlapping", () => {
    expect(sweptCircleAABB(125, 110, 0, 10, 5, box)).toBeNull();
  });
});

describe("paddleBounce", () => {
  it("goes straight up from the centre", () => {
    const v = paddleBounce(0, 500);
    expect(v.vx).toBeCloseTo(0);
    expect(v.vy).toBeCloseTo(-500);
  });

  it("uses the max angle at the edges and keeps speed", () => {
    const v = paddleBounce(1, 500);
    expect(Math.atan2(v.vx, -v.vy)).toBeCloseTo(MAX_BOUNCE_ANGLE);
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(500);
    const l = paddleBounce(-3, 500);
    expect(Math.atan2(l.vx, -l.vy)).toBeCloseTo(-MAX_BOUNCE_ANGLE);
  });
});

describe("sanitizeVelocity", () => {
  it("prevents near-horizontal loops", () => {
    const v = sanitizeVelocity(500, 1, 500, 0);
    expect(Math.abs(v.vy)).toBeGreaterThanOrEqual(150 - 1e-6);
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(500);
    expect(Math.sign(v.vx)).toBe(1);
  });
});
