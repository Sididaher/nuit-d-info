import type { Rect } from "../types";
import { clamp, DEG } from "./math";

export interface SweepHit {
  t: number; // fraction of the move in [0,1]
  nx: number; // surface normal
  ny: number;
}

/**
 * Swept circle vs AABB: moves a circle of radius r from (px,py) by (dx,dy)
 * and returns the earliest contact with `rect`, or null.
 * The rect is expanded by r (Minkowski sum) and a ray/slab test is used.
 * A circle that already overlaps the rect is ignored (no sticking).
 */
export function sweptCircleAABB(px: number, py: number, dx: number, dy: number, r: number, rect: Rect): SweepHit | null {
  const minX = rect.x - r;
  const maxX = rect.x + rect.w + r;
  const minY = rect.y - r;
  const maxY = rect.y + rect.h + r;

  if (px > minX && px < maxX && py > minY && py < maxY) return null;

  let txMin: number, txMax: number, tyMin: number, tyMax: number;

  if (dx === 0) {
    if (px <= minX || px >= maxX) return null;
    txMin = -Infinity;
    txMax = Infinity;
  } else {
    const a = (minX - px) / dx;
    const b = (maxX - px) / dx;
    txMin = Math.min(a, b);
    txMax = Math.max(a, b);
  }

  if (dy === 0) {
    if (py <= minY || py >= maxY) return null;
    tyMin = -Infinity;
    tyMax = Infinity;
  } else {
    const a = (minY - py) / dy;
    const b = (maxY - py) / dy;
    tyMin = Math.min(a, b);
    tyMax = Math.max(a, b);
  }

  const tEnter = Math.max(txMin, tyMin);
  const tExit = Math.min(txMax, tyMax);
  if (tEnter > tExit || tEnter < 0 || tEnter > 1) return null;

  if (txMin > tyMin) return { t: tEnter, nx: dx > 0 ? -1 : 1, ny: 0 };
  return { t: tEnter, nx: 0, ny: dy > 0 ? -1 : 1 };
}

export const MAX_BOUNCE_ANGLE = 65 * DEG;

/** Paddle bounce: hitOffset in [-1,1] maps to [-65°, +65°] from vertical, always upwards. */
export function paddleBounce(hitOffset: number, speed: number): { vx: number; vy: number } {
  const a = clamp(hitOffset, -1, 1) * MAX_BOUNCE_ANGLE;
  return { vx: Math.sin(a) * speed, vy: -Math.cos(a) * speed };
}

/** Keeps |vy| ≥ minRatio·speed (no endless horizontal loops) and applies a small jitter. */
export function sanitizeVelocity(vx: number, vy: number, speed: number, jitterRad: number, minRatio = 0.3): { vx: number; vy: number } {
  const a = Math.atan2(vy, vx) + jitterRad;
  let nvx = Math.cos(a) * speed;
  let nvy = Math.sin(a) * speed;
  const minVy = speed * minRatio;
  if (Math.abs(nvy) < minVy) {
    nvy = (nvy < 0 ? -1 : 1) * minVy;
    nvx = (nvx < 0 ? -1 : 1) * Math.sqrt(Math.max(0, speed * speed - nvy * nvy));
  }
  return { vx: nvx, vy: nvy };
}
