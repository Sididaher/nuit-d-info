import type { Brick, Rect, Shard } from "../types";
import { MAX_SHARDS } from "../world/World";

const GRAVITY = 1400; // px/s²
const MAX_LETTERS = 28;

// Canvas cannot read CSS variables: Engine passes the page's computed font-family.
let fontFamily = "system-ui, sans-serif";
export function setShardFont(family: string): void {
  if (family) fontFamily = family;
}

function push(shards: Shard[], s: Shard): void {
  if (shards.length >= MAX_SHARDS) shards.shift();
  shards.push(s);
}

/** Spawns a burst of shards from a rect. */
export function burst(shards: Shard[], r: Rect, color: string, count: number, power = 1): void {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = (120 + Math.random() * 380) * power;
    push(shards, {
      x: r.x + Math.random() * r.w,
      y: r.y + Math.random() * r.h,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 220 * power,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 18,
      size: 4 + Math.random() * 8,
      life: 1.2 + Math.random() * 0.8,
      color,
    });
  }
}

/** The element's real letters fly out of it. */
export function letters(shards: Shard[], b: Brick): void {
  const chars = (b.el.textContent ?? "").replace(/\s+/g, "");
  if (!chars) return;
  const n = Math.min(MAX_LETTERS, chars.length);
  const size = Math.min(48, b.data.fontSize ?? 16);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    const s = 160 + Math.random() * 320;
    push(shards, {
      x: b.rect.x + Math.random() * b.rect.w,
      y: b.rect.y + Math.random() * b.rect.h,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      rot: (Math.random() - 0.5) * 0.6,
      vr: (Math.random() - 0.5) * 10,
      size,
      life: 1.4 + Math.random() * 0.8,
      color: b.color,
      char: chars[Math.floor((i / n) * chars.length)],
    });
  }
}

/** Integrates shards in place and drops dead ones. */
export function updateShards(shards: Shard[], dt: number, floor: number): void {
  let j = 0;
  for (let i = 0; i < shards.length; i++) {
    const s = shards[i];
    s.vy += GRAVITY * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.rot += s.vr * dt;
    if (s.y > floor) { s.y = floor; s.vy *= -0.3; s.vx *= 0.7; s.vr *= 0.6; }
    s.life -= dt;
    if (s.life > 0) shards[j++] = s;
  }
  shards.length = j;
}

export function drawShards(ctx: CanvasRenderingContext2D, shards: Shard[]): void {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const s of shards) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, s.life * 2);
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.fillStyle = s.color;
    if (s.char) {
      ctx.font = `700 ${s.size}px ${fontFamily}`;
      ctx.fillText(s.char, 0, 0);
    } else {
      ctx.fillRect(-s.size / 2, -s.size / 3, s.size, s.size * 0.66);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
