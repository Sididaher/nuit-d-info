import type { Ball, Brick, BrickType } from "../types";
import { clamp } from "../core/math";

/** What a behavior may do to the game. Implemented by Engine. */
export interface GameCtx {
  balls(): Ball[];
  viewportW(): number;
  spawnBall(x: number, y: number): void;
  burst(b: Brick, count: number, power: number): void;
  letters(b: Brick): void;
  shake(amount: number): void;
}

export interface BrickBehavior {
  defaults: { hp: number; points: number; dropChance: number };
  onUpdate?(b: Brick, dt: number, ctx: GameCtx): void;
  /** Called after the ball bounced on the brick, before damage. */
  onHit?(b: Brick, ball: Ball, ctx: GameCtx): void;
  onBreak?(b: Brick, ctx: GameCtx): void;
}

const FLEE_RADIUS = 190;
const FLEE_SPEED = 520; // px/s
const RETURN_SPEED = 80; // px/s

/** Moves the element sideways, away from nearby balls, then drifts back. */
export function flee(b: Brick, dt: number, ctx: GameCtx): void {
  const d = b.data;
  if (d.ox === undefined) { d.ox = b.rect.x; d.dx = 0; }
  const cx = b.rect.x + b.rect.w / 2;
  const cy = b.rect.y + b.rect.h / 2;
  let push = 0;
  for (const ball of ctx.balls()) {
    if (ball.stuck) continue;
    const ddx = cx - ball.x;
    const dist = Math.hypot(ddx, cy - ball.y);
    if (dist < FLEE_RADIUS) push += (ddx >= 0 ? 1 : -1) * (1 - dist / FLEE_RADIUS);
  }
  let dx = d.dx ?? 0;
  if (push !== 0) dx += Math.sign(push) * FLEE_SPEED * dt * Math.min(1, Math.abs(push) * 2);
  else dx -= Math.sign(dx) * Math.min(Math.abs(dx), RETURN_SPEED * dt);
  const range = clamp(b.rect.w * 1.2, 60, 220);
  dx = clamp(dx, -range, range);
  dx = clamp(dx, -d.ox, ctx.viewportW() - b.rect.w - d.ox);
  if (dx !== d.dx) {
    d.dx = dx;
    b.rect.x = d.ox + dx;
    b.el.style.translate = `${dx.toFixed(1)}px 0`;
  }
}

/** Slow side-to-side drift for bosses that have data.vx (final boss dialogs). */
export function drift(b: Brick, dt: number, ctx: GameCtx): void {
  const vx = b.data.vx;
  if (!vx) return;
  let x = b.rect.x + vx * dt;
  const max = ctx.viewportW() - b.rect.w - 8;
  if (x < 8 || x > max) { b.data.vx = -vx; x = clamp(x, 8, max); }
  b.rect.x = x;
  b.el.style.left = `${x.toFixed(1)}px`;
}

/** Game-design table: one entry per HTML element family. Add a row to add an idea. */
export const BEHAVIORS: Record<BrickType, BrickBehavior> = {
  text: {
    defaults: { hp: 1, points: 10, dropChance: 0.1 },
    onBreak: (b, ctx) => ctx.letters(b),
  },
  heading: {
    defaults: { hp: 2, points: 40, dropChance: 0.15 },
    onBreak: (b, ctx) => { ctx.letters(b); ctx.burst(b, 24, 1.3); ctx.shake(0.3); },
  },
  image: {
    defaults: { hp: 3, points: 60, dropChance: 0.25 },
    onBreak: (b, ctx) => { ctx.burst(b, 40, 1.4); ctx.shake(0.35); },
  },
  button: {
    defaults: { hp: 1, points: 30, dropChance: 1 },
    onUpdate: flee,
  },
  link: {
    defaults: { hp: 1, points: 20, dropChance: 0.08 },
    onBreak: (b, ctx) => ctx.spawnBall(b.rect.x + b.rect.w / 2, b.rect.y + b.rect.h + 10),
  },
  nav: {
    defaults: { hp: 5, points: 120, dropChance: 0.4 },
    onHit: (_b, _ball, ctx) => ctx.shake(0.2),
  },
  input: {
    defaults: { hp: 1, points: 20, dropChance: 0.1 },
    // Chaos: the ball leaves in a random direction (same speed).
    onHit: (_b, ball) => {
      const speed = Math.hypot(ball.vx, ball.vy);
      const a = Math.random() * Math.PI * 2;
      ball.vx = Math.cos(a) * speed;
      ball.vy = Math.sin(a) * speed;
    },
  },
  boss: {
    defaults: { hp: 8, points: 500, dropChance: 1 },
    onUpdate: drift,
    onHit: (_b, _ball, ctx) => ctx.shake(0.35),
    onBreak: (b, ctx) => { ctx.burst(b, 80, 1.8); ctx.shake(1); },
  },
};
