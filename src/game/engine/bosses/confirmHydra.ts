import type { Brick } from "../types";
import { clamp } from "../core/math";

/** Final boss « Êtes-vous sûr ? »: each dialog splits into two smaller ones (1 → 2 → 4). */
export const HYDRA_LEVELS = [
  { w: 340, h: 150, hp: 4, text: "Êtes-vous sûr ?" },
  { w: 260, h: 120, hp: 3, text: "Vraiment sûr ?" },
  { w: 190, h: 96, hp: 2, text: "Sûr sûr ??" },
] as const;

export const HYDRA_MAX_DEPTH = HYDRA_LEVELS.length - 1;
export const HYDRA_TOTAL = HYDRA_LEVELS.reduce((n, _l, i) => n + 2 ** i, 0); // 7 dialogs

export interface HydraBounds { w: number; minY: number; maxBottom: number }

/** Where the two children of a dialog appear (pure, tested). */
export function childCenters(parent: { x: number; y: number; w: number; h: number }): [number, number][] {
  const cy = parent.y + parent.h / 2;
  return [
    [parent.x + parent.w * 0.1, cy + 20],
    [parent.x + parent.w * 0.9, cy - 10],
  ];
}

/** Creates one dialog element in `layer` and returns its brick. */
export function createHydra(layer: HTMLElement, depth: number, cx: number, cy: number, bounds: HydraBounds, id: number): Brick {
  const L = HYDRA_LEVELS[depth];
  const x = clamp(cx - L.w / 2, 8, bounds.w - L.w - 8);
  const y = clamp(cy - L.h / 2, bounds.minY, bounds.maxBottom - L.h);

  const el = document.createElement("div");
  el.className = `cs-hydra d${depth}`;
  el.setAttribute("role", "dialog");
  const q = document.createElement("p");
  q.className = "cs-hydra-q";
  q.textContent = L.text;
  const btns = document.createElement("div");
  btns.className = "cs-hydra-btns";
  btns.innerHTML = '<span class="yes">Oui</span><span class="no">Non</span>';
  el.append(q, btns);
  Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${L.w}px`, height: `${L.h}px` });
  layer.appendChild(el);

  return {
    id, el, type: "boss", hp: L.hp, maxHp: L.hp, points: 200 * (depth + 1), alive: true, color: "#eef0f3",
    rect: { x, y, w: L.w, h: L.h },
    data: { spawned: true, hydra: depth, label: L.text, fontSize: 18, vx: (Math.random() < 0.5 ? -1 : 1) * (50 + depth * 45) },
  };
}
