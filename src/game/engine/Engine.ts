import type { Ball, Brick, Phase, PowerUpId, Summary } from "./types";
import { EventBus } from "./events";
import { Loop } from "./loop";
import { MAX_BALLS, World } from "./world/World";
import { Input } from "./core/input";
import { clamp, DEG } from "./core/math";
import { paddleBounce, sanitizeVelocity, sweptCircleAABB, type SweepHit } from "./core/collision";
import { scanBricks } from "./bricks/scanner";
import { BEHAVIORS, type GameCtx } from "./bricks/behaviors";
import { POWERUPS, drawCapsules, makeCapsule, overlaps, pickPowerUp } from "./powerups/powerups";
import { burst, drawShards, letters, setShardFont, updateShards } from "./fx/shards";
import { sfx } from "./audio/sfx";
import { HYDRA_MAX_DEPTH, childCenters, createHydra } from "./bosses/confirmHydra";
import { TRAP_COOKIES, TRAP_HEAL, cookieSpots, createCookie } from "./bricks/cookieTrap";
import { saveBest } from "./persistence";
import { playRewind } from "./story/rewind";
import { FINAL_LEVEL, logForType, nextLevel } from "./levels";
import { isMuted, setMuted } from "./audio/synth";

const KEY_SPEED = 1100; // px/s for keyboard paddle control
const LEVEL_SPEED_STEP = 0.07; // +7 % ball speed per level
const MAX_SPEED_FACTOR = 1.6;
const SPEED_UP = 1.02; // +2 % per brick broken
const MAX_COLLISIONS_PER_STEP = 4;
const STREAK_WINDOW = 1.2; // s between breaks to keep the streak
const BLAST_RADIUS = 140;
const CRACK_CLASSES = ["cs-brick-hit", "cs-crack-1", "cs-crack-2", "cs-crack-3"];

export class Engine {
  readonly events = new EventBus();
  readonly world = new World();
  phase: Phase = "idle";

  private ctx: CanvasRenderingContext2D;
  private input: Input;
  private loop: Loop;
  private gctx: GameCtx;
  private brokenStack: Brick[] = [];
  private totalBricks = 0;
  private streak = 0;
  private sinceBreak = 99;
  private shake = 0;
  private timers: Partial<Record<PowerUpId, number>> = {};
  private armed404 = false;
  private colors = { ink: "#eef0f3", accent: "#ff4d2e", pierce: "#22a565" };
  private nextId = 0;
  private finalStarted = false; // final boss « Êtes-vous sûr ? » spawned
  private spawnLayer: HTMLElement | null = null; // engine-made bricks (boss dialogs, mini-cookies)
  private playTime = 0; // seconds spent in "playing"
  private bestCombo = 1;
  private cancelRewind: (() => void) | null = null;
  private level = 1;
  private levelSpeed = 0;
  private dormantHosts = new Set<HTMLElement>(); // pop-ups / elements waiting for their level
  private interrupted = false; // a new round started during this update: stop moving old balls
  private shakeRoot: HTMLElement | null = null;
  private reducedMQ: MediaQueryList | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unavailable");
    this.ctx = ctx;
    this.input = new Input(canvas);
    this.loop = new Loop((dt) => this.update(dt), () => this.render());
    this.gctx = {
      balls: () => this.world.balls,
      viewportW: () => this.world.w,
      spawnBall: (x, y) => this.spawnBall(x, y),
      burst: (b, n, p) => burst(this.world.shards, b.rect, b.color, n, p),
      letters: (b) => letters(this.world.shards, b),
      shake: (n) => { this.shake = Math.min(1, this.shake + n); },
    };
    // Mouse capture lost (Échap, Alt+Tab…): pause, so the player never loses control silently.
    this.input.onLockLost = () => {
      if (this.phase === "playing" || this.phase === "ready") this.setPhase("paused");
    };
    this.input.onMute = () => this.toggleMute();
  }

  // ---------- lifecycle ----------

  start(): void {
    if (this.phase !== "idle") return;
    const body = getComputedStyle(document.body);
    this.colors.ink = body.color || this.colors.ink;
    setShardFont(body.fontFamily);
    this.fitCanvas();
    const w = this.world;
    w.setPaddleWidth(w.paddle.baseW);
    w.centerPaddle();
    Object.assign(w, { lives: 3, score: 0, broken: 0, speed: w.baseSpeed, shards: [], capsules: [] });
    this.streak = 0;
    this.timers = {};
    this.armed404 = false;
    this.brokenStack = [];
    this.finalStarted = false;
    this.playTime = 0;
    this.bestCombo = 1;
    this.shakeRoot = document.getElementById("cs-shake-root");
    this.reducedMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.rescan();
    this.setupLevels();
    w.resetBall();

    this.input.attach();
    window.addEventListener("resize", this.onResize);
    document.addEventListener("visibilitychange", this.onVisibility);
    this.emitAll();
    this.setPhase("ready");
    this.loop.start();
  }

  /** Leaves the game and restores the page exactly as it was. */
  quit(): void {
    if (this.phase === "idle") return;
    this.cancelRewind?.();
    this.cancelRewind = null;
    this.removeSpawnLayer(false);
    this.loop.stop();
    this.input.detach();
    window.removeEventListener("resize", this.onResize);
    document.removeEventListener("visibilitychange", this.onVisibility);
    for (const b of this.world.bricks) {
      b.el.classList.remove(...CRACK_CLASSES);
      b.el.style.visibility = "";
      b.el.style.translate = "";
    }
    for (const host of this.dormantHosts) {
      host.style.visibility = "";
      for (const a of host.getAnimations?.() ?? []) a.cancel();
    }
    this.dormantHosts.clear();
    Object.assign(this.world, { bricks: [], shards: [], capsules: [] });
    this.brokenStack = [];
    this.setShake(0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.setPhase("idle");
  }

  /** Restarts after a game over (broken bricks stay broken). */
  retry(): void {
    if (this.phase !== "gameOver") return;
    this.world.lives = 3;
    this.events.emit({ t: "life", lives: 3 });
    this.resetRound();
    this.input.requestLock(); // called from a click: allowed to capture the mouse again
  }

  toggleMute(): void {
    setMuted(!isMuted());
    this.events.emit({ t: "muted", muted: isMuted() });
  }

  /** Ending: from the 404 screen, every broken element flies back into place. */
  rewind(): void {
    if (this.phase !== "cleared") return;
    this.setPhase("rewind");
    this.removeSpawnLayer(true);
    for (const b of this.world.bricks) {
      b.el.classList.remove(...CRACK_CLASSES);
      b.el.style.translate = "";
    }
    // Pop-ups and boss dialogs were the infection: they never come back.
    const elements = this.brokenStack
      .filter((b) => !b.data.spawned && !b.el.closest(".cs-infection"))
      .map((b) => b.el);
    this.cancelRewind = playRewind({
      elements,
      reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onDone: () => {
        this.cancelRewind = null;
        this.quit();
        this.events.emit({ t: "freed" });
      },
    });
  }

  togglePause(): void {
    if (this.phase === "paused") {
      this.setPhase(this.world.balls.some((b) => b.stuck) ? "ready" : "playing");
      this.input.requestLock();
    }
    else if (this.phase === "playing" || this.phase === "ready") this.setPhase("paused");
  }

  destroy(): void {
    this.quit();
    this.events.clear();
  }

  // ---------- systems ----------

  private update(dt: number): void {
    if (this.input.consumePause()) this.togglePause();
    if (this.phase === "paused") { this.input.consumeLaunch(); return; }
    if (this.phase === "playing") this.playTime += dt;
    updateShards(this.world.shards, dt, this.world.h - 4);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.sinceBreak += dt;
    if (this.sinceBreak > STREAK_WINDOW) this.streak = 0;
    if (this.phase !== "playing" && this.phase !== "ready") { this.input.consumeLaunch(); return; }

    this.updatePaddle(dt);
    this.updateTimers(dt);
    for (const b of this.world.bricks) if (b.alive) BEHAVIORS[b.type].onUpdate?.(b, dt, this.gctx);
    this.updateCapsules(dt);

    const launch = this.input.consumeLaunch();
    for (const ball of this.world.balls) {
      if (ball.stuck) {
        const p = this.world.paddle;
        ball.x = p.x + p.w / 2;
        ball.y = p.y - ball.r - 1;
        if (launch) this.launchBall(ball);
      } else {
        this.moveBall(ball, dt);
      }
      if ((this.phase as Phase) === "cleared" || this.interrupted) { this.interrupted = false; return; }
    }
    this.world.balls = this.world.balls.filter((b) => b.y - b.r <= this.world.h);
    if (this.world.balls.length === 0) this.loseLife();
  }

  private updatePaddle(dt: number): void {
    const p = this.world.paddle;
    const w = this.world.w;
    if (this.input.pointerX !== null) p.targetX = this.input.pointerX;
    if (this.input.left) p.targetX -= KEY_SPEED * dt;
    if (this.input.right) p.targetX += KEY_SPEED * dt;
    p.targetX = clamp(p.targetX, p.w / 2, w - p.w / 2);
    // Direct follow: the paddle is exactly under the mouse (no lag, no "slow" feeling).
    p.x = clamp(p.targetX - p.w / 2, 0, w - p.w);
  }

  private launchBall(ball: Ball): void {
    const v = paddleBounce((Math.random() - 0.5) * 0.4, this.world.speed);
    Object.assign(ball, { vx: v.vx, vy: v.vy, stuck: false });
    sfx.paddle();
    this.setPhase("playing");
  }

  private spawnBall(x: number, y: number): void {
    if (this.world.balls.length >= MAX_BALLS) return;
    const a = (Math.random() - 0.5) * 80 * DEG;
    const s = this.world.speed;
    this.world.balls.push({ x, y, vx: Math.sin(a) * s, vy: -Math.cos(a) * s, r: 8, stuck: false });
  }

  private moveBall(ball: Ball, dt: number): void {
    const { w } = this.world;
    const pierce = (this.timers.displayNone ?? 0) > 0;
    let remaining = 1;
    for (let i = 0; i < MAX_COLLISIONS_PER_STEP && remaining > 0; i++) {
      const dx = ball.vx * dt * remaining;
      const dy = ball.vy * dt * remaining;
      let best: SweepHit | null = null;
      let bestBrick: Brick | null = null;
      for (const b of this.world.bricks) {
        if (!b.alive) continue;
        const h = sweptCircleAABB(ball.x, ball.y, dx, dy, ball.r, b.rect);
        if (h && (!best || h.t < best.t)) { best = h; bestBrick = b; }
      }
      if (ball.vy > 0) {
        const p = this.world.paddle;
        const h = sweptCircleAABB(ball.x, ball.y, dx, dy, ball.r, { x: p.x, y: p.y, w: p.w, h: p.h });
        if (h && h.ny === -1 && (!best || h.t < best.t)) { best = h; bestBrick = null; }
      }
      if (!best) { ball.x += dx; ball.y += dy; break; }

      ball.x += dx * best.t + best.nx * 0.01;
      ball.y += dy * best.t + best.ny * 0.01;
      remaining *= 1 - best.t;

      if (!bestBrick) {
        const p = this.world.paddle;
        const v = paddleBounce(((ball.x - p.x) / p.w) * 2 - 1, this.world.speed);
        Object.assign(ball, v);
        sfx.paddle();
      } else if (pierce) {
        // display:none — the ball goes through everything.
        this.damage(bestBrick, bestBrick.type === "boss" ? 2 : bestBrick.hp);
      } else {
        if (best.nx !== 0) ball.vx = -ball.vx;
        if (best.ny !== 0) ball.vy = -ball.vy;
        BEHAVIORS[bestBrick.type].onHit?.(bestBrick, ball, this.gctx);
        const impact = { x: ball.x, y: ball.y };
        this.damage(bestBrick, 1);
        if (this.armed404) this.explode(impact.x, impact.y);
        Object.assign(ball, sanitizeVelocity(ball.vx, ball.vy, this.world.speed, (Math.random() - 0.5) * 4 * DEG));
      }
      if (this.phase === "cleared" || this.interrupted) return;
    }

    // Walls (left, right, top). Bottom is open.
    if (ball.x - ball.r < 0) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); sfx.wall(); }
    else if (ball.x + ball.r > w) { ball.x = w - ball.r; ball.vx = -Math.abs(ball.vx); sfx.wall(); }
    if (ball.y - ball.r < 0) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); sfx.wall(); }
  }

  /** Removes `n` HP; breaks the brick at 0. */
  private damage(b: Brick, n: number): void {
    if (!b.alive) return;
    b.hp -= n;
    this.events.emit({ t: "brickHit", id: b.id });
    if (b.hp <= 0) { this.breakBrick(b); return; }
    if (b.type === "boss") sfx.bossHit(); else sfx.hit();
    burst(this.world.shards, b.rect, b.color, 4, 0.5);
    const level = clamp(Math.ceil(((b.maxHp - b.hp) / b.maxHp) * 3), 1, 3);
    b.el.classList.remove(...CRACK_CLASSES);
    void b.el.offsetWidth; // restart the hit animation
    b.el.classList.add(`cs-crack-${level}`, "cs-brick-hit");
  }

  private breakBrick(b: Brick): void {
    const w = this.world;
    b.alive = false;
    b.el.style.visibility = "hidden";
    b.el.classList.remove(...CRACK_CLASSES);
    this.brokenStack.push(b);
    this.streak = this.sinceBreak <= STREAK_WINDOW ? this.streak + 1 : 1;
    this.sinceBreak = 0;
    const combo = Math.min(8, this.streak);
    this.bestCombo = Math.max(this.bestCombo, combo);
    const pts = b.points * combo;
    if (!b.data.spawned) w.broken++; // % destroyed counts the site only
    w.score += pts;
    w.speed = Math.min(w.speed * SPEED_UP, this.levelSpeed * MAX_SPEED_FACTOR);
    const size = Math.sqrt(b.rect.w * b.rect.h);
    burst(w.shards, b.rect, b.color, clamp(Math.round(size / 6), 8, 40), 1);
    this.shake = Math.min(1, this.shake + 0.2 + size / 1400);
    if (b.type === "boss") sfx.explode(); else sfx.break(this.streak);

    const behavior = BEHAVIORS[b.type];
    behavior.onBreak?.(b, this.gctx);
    if (Math.random() < behavior.defaults.dropChance) {
      w.capsules.push(makeCapsule(pickPowerUp(Math.random, b.type === "button" || b.type === "boss"), b.rect.x + b.rect.w / 2, b.rect.y + b.rect.h / 2));
    }
    // A defeated boss takes its remaining parts with it (they would be invisible but solid).
    if (b.type === "boss" && b.data.group) {
      for (const t of w.bricks) if (t.alive && t.data.group === b.data.group) this.breakBrick(t);
    }
    // Console: one line per destroyed pop-up family, or per notable page element.
    if (b.data.log) {
      if (!w.bricks.some((t) => t !== b && t.alive && t.data.log === b.data.log)) this.log(b.data.log);
    } else if (!b.data.spawned) {
      const msg = logForType(b.type, b.el.tagName);
      if (msg) this.log(msg);
    }
    // Weak point: hurts (boss) or destroys (pop-up) its whole group.
    if (b.data.weak) {
      if (w.bricks.some((t) => t.alive && t.type === "boss" && t.data.group === b.data.weak)) {
        this.log(`Point faible touché : −${b.data.weakDmg ?? 3} PV`);
      }
      for (const t of w.bricks) {
        if (t === b || !t.alive || t.data.group !== b.data.weak) continue;
        if (t.type === "boss") this.damage(t, b.data.weakDmg ?? 3);
        else this.breakBrick(t);
      }
    }

    if (b.data.trap) this.springTrap(b);
    // Hydra: a dialog splits into two smaller ones.
    if (b.data.hydra !== undefined && b.data.hydra < HYDRA_MAX_DEPTH) {
      for (const [cx, cy] of childCenters(b.rect)) this.spawnHydra(b.data.hydra + 1, cx, cy);
      this.log("« Êtes-vous sûr ? » se dédouble !", "warn");
    }

    this.events.emit({ t: "brickBreak", id: b.id, points: pts });
    this.events.emit({ t: "score", score: w.score, combo });
    this.emitProgress();
    if (w.aliveCount === 0 && this.phase !== "cleared") {
      const next = nextLevel(w.bricks.filter((t) => t.data.dormant).map((t) => t.data.level ?? 1), this.level);
      if (next !== null) this.startLevel(next);
      else if (!this.finalStarted) this.startFinalBoss();
      else this.victory();
    }
  }

  // ---------- final boss & ending ----------

  private startFinalBoss(): void {
    const w = this.world;
    this.finalStarted = true;
    this.spawnHydra(0, w.w / 2, Math.max(150, w.h * 0.3));
    this.beginRound(FINAL_LEVEL);
    this.log("Boîte de dialogue détectée : « Êtes-vous sûr ? »", "warn");
    sfx.bossHit();
    this.shake = Math.min(1, this.shake + 0.6);
  }

  // ---------- levels ----------

  /** Keeps only the first level solid; later pop-ups / elements wait (hidden) for their turn. */
  private setupLevels(): void {
    const bricks = this.world.bricks;
    this.level = bricks.reduce((m, b) => Math.min(m, b.data.level ?? 1), Infinity);
    if (!Number.isFinite(this.level)) this.level = 1;
    this.levelSpeed = this.world.baseSpeed;
    const hosts = new Set<HTMLElement>();
    for (const b of bricks) {
      if ((b.data.level ?? 1) <= this.level) continue;
      b.alive = false;
      b.data.dormant = true;
      hosts.add(b.el.closest<HTMLElement>("[data-level]") ?? b.el);
    }
    for (const host of hosts) {
      this.dormantHosts.add(host);
      if (this.reduced() || !host.animate) { host.style.visibility = "hidden"; continue; }
      host.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(0.85)" }], { duration: 320, easing: "ease-in", fill: "forwards" });
      // A timer, not onfinish: animations freeze in background tabs, timers still run.
      window.setTimeout(() => { if (this.dormantHosts.has(host)) host.style.visibility = "hidden"; }, 340);
    }
    this.events.emit({ t: "level", level: this.level });
    if (hosts.size) this.log(`${hosts.size} éléments intrusifs en embuscade…`, "warn");
  }

  /** Next wave: its pop-ups come back on screen and become solid. */
  private startLevel(n: number): void {
    const woken = new Set<HTMLElement>();
    for (const b of this.world.bricks) {
      if (!b.data.dormant || b.data.level !== n) continue;
      const host = b.el.closest<HTMLElement>("[data-level]") ?? b.el;
      if (!woken.has(host)) {
        woken.add(host);
        this.dormantHosts.delete(host);
        host.style.visibility = "";
        for (const a of host.getAnimations?.() ?? []) a.cancel(); // drop the fade-out fill
        if (!this.reduced() && host.animate) {
          host.animate([{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: "cubic-bezier(0.2, 1.5, 0.4, 1)" });
        }
      }
      b.data.dormant = false;
      b.alive = true;
      const r = b.el.getBoundingClientRect();
      b.rect = { x: r.left, y: r.top, w: r.width, h: r.height };
    }
    this.beginRound(n);
    this.log(`Pop-up détectée ! Niveau ${n}`, "warn");
    sfx.malus();
  }

  /** Common to every level start: ball back on the paddle, a bit faster each level. */
  private beginRound(level: number): void {
    const w = this.world;
    this.level = level;
    this.levelSpeed = w.baseSpeed * (1 + LEVEL_SPEED_STEP * (level - 1));
    this.interrupted = true;
    this.events.emit({ t: "level", level });
    this.resetRound();
  }

  private spawnHydra(depth: number, cx: number, cy: number): void {
    this.world.bricks.push(createHydra(this.layer(), depth, cx, cy, this.spawnBounds(), this.nextId++));
  }

  private layer(): HTMLElement {
    if (!this.spawnLayer) {
      this.spawnLayer = document.createElement("div");
      this.spawnLayer.id = "cs-spawn-layer";
      document.body.appendChild(this.spawnLayer);
    }
    return this.spawnLayer;
  }

  private spawnBounds() {
    const w = this.world;
    return { w: w.w, minY: 70, maxBottom: w.paddle.y - 60 };
  }

  /** « Tout accepter »: the banner heals and the page fills with mini-cookies. */
  private springTrap(b: Brick): void {
    const w = this.world;
    // No trap once its boss is dead (the banner takes its parts with it).
    const boss = w.bricks.find((t) => t.alive && t.type === "boss" && t.data.group === b.data.trap);
    if (!boss) return;
    boss.hp = Math.min(boss.maxHp, boss.hp + TRAP_HEAL);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const [x, y] of cookieSpots(b.rect, TRAP_COOKIES, this.spawnBounds())) {
      w.bricks.push(createCookie(this.layer(), x, y, b.rect, this.nextId++, reduced));
    }
    this.events.emit({ t: "pickup", label: `Cookies acceptés 🍪 ×${TRAP_COOKIES}`, kind: "malus" });
    this.log("Piège ! Vous avez tout accepté…", "warn");
    sfx.malus();
    this.shake = Math.min(1, this.shake + 0.4);
  }

  private removeSpawnLayer(fade: boolean): void {
    const layer = this.spawnLayer;
    this.spawnLayer = null;
    if (!layer) return;
    if (!fade) { layer.remove(); return; }
    layer.classList.add("is-leaving");
    window.setTimeout(() => layer.remove(), 400);
  }

  private victory(): void {
    const w = this.world;
    w.balls = [];
    w.capsules = [];
    this.timers = {};
    this.armed404 = false;
    w.setPaddleWidth(w.paddle.baseW);
    this.emitPowerUps();
    sfx.cleared();
    this.log("Toutes les menaces supprimées");
    const { best, record } = saveBest(w.score);
    const summary: Summary = {
      score: w.score,
      destroyedPct: this.destroyedPct(),
      seconds: Math.round(this.playTime),
      bestCombo: this.bestCombo,
      best,
      record,
    };
    this.events.emit({ t: "summary", summary });
    this.setPhase("cleared");
  }

  /** 404 power-up: the next impact blows up everything around it. */
  private explode(x: number, y: number): void {
    this.armed404 = false;
    this.emitPowerUps();
    sfx.explode();
    this.shake = 1;
    burst(this.world.shards, { x: x - 40, y: y - 40, w: 80, h: 80 }, this.colors.accent, 60, 2);
    for (const b of [...this.world.bricks]) { // copy: hydras may split during the loop
      if (!b.alive) continue;
      const cx = clamp(x, b.rect.x, b.rect.x + b.rect.w);
      const cy = clamp(y, b.rect.y, b.rect.y + b.rect.h);
      if (Math.hypot(cx - x, cy - y) <= BLAST_RADIUS) this.damage(b, b.type === "boss" ? 3 : b.hp);
    }
  }

  // ---------- power-ups ----------

  private updateCapsules(dt: number): void {
    const w = this.world;
    const p = w.paddle;
    w.capsules = w.capsules.filter((c) => {
      c.y += c.vy * dt;
      if (overlaps(c, p)) { this.applyPowerUp(c.id); return false; }
      return c.y < w.h;
    });
  }

  private applyPowerUp(id: PowerUpId): void {
    const def = POWERUPS[id];
    const w = this.world;
    if (def.kind === "bonus") sfx.powerUp(); else sfx.malus();
    this.events.emit({ t: "pickup", label: def.label, kind: def.kind });
    this.log(def.kind === "bonus" ? `${def.label} activé` : `${def.label} : un élément revient`, def.kind === "bonus" ? "good" : "warn");
    switch (id) {
      case "displayNone": this.timers.displayNone = def.duration; break;
      case "important":
        this.timers.important = def.duration;
        w.setPaddleWidth(w.paddle.baseW * 1.8);
        break;
      case "notFound404": this.armed404 = true; break;
      case "multiball":
        for (const b of [...w.balls]) if (!b.stuck) { this.spawnBall(b.x, b.y); this.spawnBall(b.x, b.y); }
        if (w.balls.every((b) => b.stuck)) this.spawnBall(w.paddle.x + w.paddle.w / 2, w.paddle.y - 12);
        break;
      case "ctrlZ": this.undoLastBreak(); break;
    }
    this.emitPowerUps();
  }

  /** Ctrl+Z malus: the last broken element comes back, fully repaired. */
  private undoLastBreak(): void {
    // Only page elements come back: bosses and engine-made bricks (mini-cookies) are not counted in %.
    const b = [...this.brokenStack].reverse().find((x) => x.type !== "boss" && !x.data.spawned && !x.alive);
    if (!b) return;
    this.brokenStack.splice(this.brokenStack.lastIndexOf(b), 1);
    Object.assign(b, { alive: true, hp: b.maxHp });
    b.el.style.visibility = "";
    this.world.broken--;
    this.emitProgress();
  }

  private updateTimers(dt: number): void {
    let changed = false;
    for (const id of Object.keys(this.timers) as PowerUpId[]) {
      const left = (this.timers[id] ?? 0) - dt;
      if (left > 0) { this.timers[id] = left; continue; }
      delete this.timers[id];
      if (id === "important") this.world.setPaddleWidth(this.world.paddle.baseW);
      changed = true;
    }
    if (changed) this.emitPowerUps();
  }

  private loseLife(): void {
    const w = this.world;
    w.lives--;
    sfx.lifeLost();
    this.shake = 0.6;
    this.log(w.lives > 1 ? `Balle perdue (${w.lives - 1} restante${w.lives > 2 ? "s" : ""})` : "Dernière balle perdue", "warn");
    this.events.emit({ t: "life", lives: w.lives });
    if (w.lives <= 0) { this.setPhase("gameOver"); return; }
    this.resetRound();
  }

  private resetRound(): void {
    const w = this.world;
    this.timers = {};
    this.armed404 = false;
    w.capsules = [];
    w.setPaddleWidth(w.paddle.baseW);
    w.speed = this.levelSpeed || w.baseSpeed;
    w.resetBall();
    this.emitPowerUps();
    this.setPhase("ready");
  }

  private rescan(): void {
    // Finish entrance animations (pop-ups…) so rects are final. Infinite loops are left alone.
    for (const a of document.getAnimations?.() ?? []) {
      const end = a.effect?.getComputedTiming().endTime;
      if (typeof end === "number" && Number.isFinite(end)) a.finish();
    }
    this.world.bricks = scanBricks({
      root: document.body,
      viewport: { w: this.world.w, h: this.world.h },
      maxBottom: this.world.paddle.y - 60,
      startId: 0,
    });
    this.totalBricks = this.world.bricks.length;
    this.nextId = this.totalBricks;
  }

  // ---------- rendering ----------

  private render(): void {
    const { ctx } = this;
    const { w, h, paddle, balls, shards, capsules, bricks } = this.world;
    ctx.clearRect(0, 0, w, h);
    drawShards(ctx, shards);
    drawCapsules(ctx, capsules);
    for (const b of bricks) if (b.alive && b.type === "boss") this.drawBossBar(b);

    if (this.phase !== "cleared" && this.phase !== "rewind") {
      ctx.fillStyle = this.timers.important ? this.colors.pierce : this.colors.ink;
      ctx.beginPath();
      ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, paddle.h / 2);
      ctx.fill();
    }

    const c = this.timers.displayNone ? this.colors.pierce : this.armed404 ? "#ffb020" : this.colors.accent;
    ctx.fillStyle = c;
    for (const b of balls) {
      // Cheap glow (shadowBlur is slow on many GPUs): a translucent halo + the ball.
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    this.setShake(this.shake);
  }

  private drawBossBar(b: Brick): void {
    const { ctx } = this;
    const bw = Math.min(260, b.rect.w * 0.6);
    const x = b.rect.x + (b.rect.w - bw) / 2;
    const y = b.rect.y - 22;
    ctx.fillStyle = "rgba(14,16,19,0.85)";
    ctx.beginPath();
    ctx.roundRect(x - 4, y - 16, bw + 8, 30, 8);
    ctx.fill();
    ctx.fillStyle = "#ff4d2e";
    ctx.fillRect(x, y + 2, (bw * b.hp) / b.maxHp, 6);
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.strokeRect(x, y + 2, bw, 6);
    ctx.fillStyle = "#fff";
    ctx.font = "600 11px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(`BOSS · ${b.data.label ?? "???"}`, x, y - 3);
  }

  /** Screen shake on the site wrapper (trauma²). Disabled with reduced motion. */
  private setShake(trauma: number): void {
    const root = this.shakeRoot;
    if (!root) return;
    if (trauma <= 0.01 || this.reduced()) {
      if (root.style.transform) root.style.transform = "";
      return;
    }
    const s = trauma * trauma * 12;
    root.style.transform = `translate(${(Math.random() - 0.5) * s}px, ${(Math.random() - 0.5) * s}px)`;
  }

  private fitCanvas(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.world.resize(w, h);
  }

  private onResize = (): void => {
    this.fitCanvas();
    for (const b of this.world.bricks) {
      b.el.style.translate = "";
      b.data.ox = undefined;
      const r = b.el.getBoundingClientRect();
      b.rect = { x: r.left, y: r.top, w: r.width, h: r.height };
    }
    for (const ball of this.world.balls) {
      ball.x = clamp(ball.x, ball.r, this.world.w - ball.r);
      ball.y = Math.min(ball.y, this.world.h - 60);
    }
  };

  private onVisibility = (): void => {
    if (document.hidden && (this.phase === "playing" || this.phase === "ready")) this.setPhase("paused");
  };

  // ---------- events ----------

  private reduced(): boolean {
    return this.reducedMQ?.matches ?? false;
  }

  private log(text: string, kind: "good" | "warn" = "good"): void {
    this.events.emit({ t: "log", text, kind });
  }

  private setPhase(phase: Phase): void {
    if (this.phase === phase) return;
    this.phase = phase;
    // Menus need a visible cursor: give the mouse back outside of play.
    if (phase !== "playing" && phase !== "ready") this.input.releaseLock();
    this.events.emit({ t: "phase", phase });
  }

  private emitPowerUps(): void {
    const active = Object.keys(this.timers) as PowerUpId[];
    if (this.armed404) active.push("notFound404");
    this.events.emit({ t: "powerUps", active });
  }

  private destroyedPct(): number {
    return this.totalBricks ? Math.round((this.world.broken / this.totalBricks) * 100) : 0;
  }

  private emitProgress(): void {
    this.events.emit({ t: "progress", destroyedPct: this.destroyedPct() });
  }

  private emitAll(): void {
    this.events.emit({ t: "life", lives: this.world.lives });
    this.events.emit({ t: "score", score: this.world.score, combo: 1 });
    this.events.emit({ t: "muted", muted: isMuted() });
    this.emitPowerUps();
    this.emitProgress();
  }
}
