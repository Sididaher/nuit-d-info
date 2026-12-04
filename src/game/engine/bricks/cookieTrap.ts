import type { Brick, Rect } from "../types";
import { clamp } from "../core/math";

/** « Tout accepter » trap: breaking it drops this many mini-cookies on the page. */
export const TRAP_COOKIES = 6;
export const TRAP_HEAL = 2; // the cookie banner regenerates
const SIZE = 38;

export interface SpawnBounds { w: number; minY: number; maxBottom: number }

/** Where the mini-cookies land: spread across the width, above the banner (pure, tested). */
export function cookieSpots(origin: Rect, n: number, b: SpawnBounds, rand: () => number = Math.random): [number, number][] {
  const spots: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const x = clamp((b.w * (i + 0.5)) / n - SIZE / 2 + (rand() - 0.5) * 40, 8, b.w - SIZE - 8);
    const y = clamp(origin.y - 80 - rand() * 220, b.minY, b.maxBottom - SIZE);
    spots.push([x, y]);
  }
  return spots;
}

/** One mini-cookie brick, flying out of `from` to (x, y). */
export function createCookie(layer: HTMLElement, x: number, y: number, from: Rect, id: number, reduced: boolean): Brick {
  const el = document.createElement("span");
  el.className = "cs-mini-cookie";
  el.textContent = "🍪";
  Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${SIZE}px`, height: `${SIZE}px` });
  layer.appendChild(el);
  if (!reduced && el.animate) {
    const dx = from.x + from.w / 2 - (x + SIZE / 2);
    const dy = from.y + from.h / 2 - (y + SIZE / 2);
    el.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(0.3) rotate(-180deg)` }, { transform: "none" }],
      { duration: 450, easing: "cubic-bezier(0.2, 1.3, 0.4, 1)" },
    );
  }
  return {
    id, el, type: "text", hp: 1, maxHp: 1, points: 15, alive: true, color: "#c98a3e",
    rect: { x, y, w: SIZE, h: SIZE },
    data: { spawned: true, fontSize: 26, log: "Cookies refusés un par un" },
  };
}
