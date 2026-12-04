import type { Capsule, PowerUpId } from "../types";

export interface PowerUpDef {
  id: PowerUpId;
  label: string; // shown on the falling capsule
  kind: "bonus" | "malus";
  duration: number; // seconds; 0 = instant / one-shot
  weight: number; // drop probability weight
}

/** Power-up table. Add a row to add an idea; its effect lives in Engine.applyPowerUp(). */
export const POWERUPS: Record<PowerUpId, PowerUpDef> = {
  displayNone: { id: "displayNone", label: "display:none", kind: "bonus", duration: 5, weight: 3 },
  important: { id: "important", label: "!important", kind: "bonus", duration: 10, weight: 3 },
  notFound404: { id: "notFound404", label: "404", kind: "bonus", duration: 0, weight: 2 },
  multiball: { id: "multiball", label: "Multiball", kind: "bonus", duration: 0, weight: 3 },
  ctrlZ: { id: "ctrlZ", label: "Ctrl+Z", kind: "malus", duration: 0, weight: 2 },
};

/** Weighted random pick. `bonusOnly` excludes maluses (e.g. drops from buttons). */
export function pickPowerUp(rand: () => number = Math.random, bonusOnly = false): PowerUpId {
  const defs = Object.values(POWERUPS).filter((d) => !bonusOnly || d.kind === "bonus");
  const total = defs.reduce((s, d) => s + d.weight, 0);
  let r = rand() * total;
  for (const d of defs) {
    r -= d.weight;
    if (r < 0) return d.id;
  }
  return defs[defs.length - 1].id;
}

export const CAPSULE_SPEED = 230; // px/s

export function makeCapsule(id: PowerUpId, x: number, y: number): Capsule {
  const w = Math.max(64, POWERUPS[id].label.length * 9 + 24);
  return { id, x: x - w / 2, y, vy: CAPSULE_SPEED, w, h: 22 };
}

/** AABB overlap test (capsule vs paddle). */
export function overlaps(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function drawCapsules(ctx: CanvasRenderingContext2D, caps: Capsule[]): void {
  ctx.font = "600 12px ui-monospace, 'IBM Plex Mono', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const c of caps) {
    const def = POWERUPS[c.id];
    ctx.fillStyle = def.kind === "bonus" ? "#2fa774" : "#ef5b52";
    ctx.beginPath();
    ctx.roundRect(c.x, c.y, c.w, c.h, c.h / 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(def.label, c.x + c.w / 2, c.y + c.h / 2 + 1);
  }
}
