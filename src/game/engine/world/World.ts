import type { Ball, Brick, Capsule, Paddle, Shard } from "../types";
import { clamp } from "../core/math";

export const MAX_SHARDS = 500;
export const MAX_BALLS = 6;

/** Plain data container; systems in Engine mutate it. */
export class World {
  w = 0;
  h = 0;
  bricks: Brick[] = [];
  balls: Ball[] = [];
  shards: Shard[] = [];
  capsules: Capsule[] = [];
  paddle: Paddle = { x: 0, y: 0, w: 120, h: 12, baseW: 120, targetX: 0 };
  baseSpeed = 520;
  speed = 520;
  lives = 3;
  score = 0;
  broken = 0;

  resize(w: number, h: number): void {
    this.w = w;
    this.h = h;
    const p = this.paddle;
    const ratio = p.w / p.baseW || 1;
    p.baseW = clamp(w * 0.12, 90, 170);
    p.w = p.baseW * ratio;
    p.h = 12;
    p.y = h - 44;
    p.x = clamp(p.x, 0, w - p.w);
    this.baseSpeed = clamp(h * 0.75, 420, 700);
  }

  /** Changes paddle width around its centre. */
  setPaddleWidth(width: number): void {
    const p = this.paddle;
    const cx = p.x + p.w / 2;
    p.w = width;
    p.x = clamp(cx - width / 2, 0, this.w - width);
  }

  centerPaddle(): void {
    this.paddle.x = (this.w - this.paddle.w) / 2;
    this.paddle.targetX = this.w / 2;
  }

  /** Puts a single ball on the paddle, waiting for launch. */
  resetBall(): void {
    const p = this.paddle;
    this.balls = [{ x: p.x + p.w / 2, y: p.y - 9, vx: 0, vy: 0, r: 8, stuck: true }];
  }

  get aliveCount(): number {
    let n = 0;
    for (const b of this.bricks) if (b.alive) n++;
    return n;
  }
}
