// Shared engine types. Pure TypeScript: no React / Next imports in src/game/engine/**.

export type Rect = { x: number; y: number; w: number; h: number }; // viewport px

export type BrickType = "text" | "image" | "button" | "link" | "heading" | "nav" | "input" | "boss";

export interface BrickData {
  fontSize?: number; // for flying letters
  group?: string; // data-group of the closest ancestor (pop-up / boss family)
  weak?: string; // data-weak: breaking this brick hurts that group
  weakDmg?: number; // damage dealt to a boss of that group
  label?: string; // boss name
  ox?: number; // fleeing: original x
  dx?: number; // fleeing: current offset
  hydra?: number; // final boss split depth (0 = biggest)
  vx?: number; // drifting speed (px/s)
  spawned?: boolean; // created by the engine (boss dialogs, mini-cookies): not part of the site
  level?: number; // level the brick belongs to (1..3)
  dormant?: boolean; // waiting for its level: hidden and not solid
  log?: string; // console message when its whole family is destroyed
  trap?: string; // data-trap: breaking it punishes the player (heals that group's boss…)
}

export interface Brick {
  id: number;
  el: HTMLElement;
  rect: Rect;
  type: BrickType;
  hp: number;
  maxHp: number;
  points: number;
  alive: boolean;
  color: string; // used for shards
  data: BrickData;
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  stuck: boolean; // waiting on the paddle for launch
}

export interface Paddle {
  x: number; // left edge
  y: number; // top edge
  w: number;
  h: number;
  baseW: number;
  targetX: number; // desired centre x from input
}

export interface Shard {
  x: number; y: number; vx: number; vy: number;
  rot: number; vr: number; size: number; life: number; color: string;
  char?: string; // flying letter instead of a rectangle
}

export type PowerUpId = "displayNone" | "important" | "notFound404" | "multiball" | "ctrlZ";

export interface Capsule { x: number; y: number; vy: number; id: PowerUpId; w: number; h: number }

export type Phase = "idle" | "ready" | "playing" | "paused" | "gameOver" | "cleared" | "rewind";

export interface Summary {
  score: number;
  destroyedPct: number;
  seconds: number;
  bestCombo: number;
  best: number; // high score
  record: boolean; // new high score
}

export type GameEvent =
  | { t: "phase"; phase: Phase }
  | { t: "brickHit"; id: number }
  | { t: "brickBreak"; id: number; points: number }
  | { t: "life"; lives: number }
  | { t: "score"; score: number; combo: number }
  | { t: "progress"; destroyedPct: number }
  | { t: "powerUps"; active: PowerUpId[] }
  | { t: "pickup"; label: string; kind: "bonus" | "malus" }
  | { t: "summary"; summary: Summary }
  | { t: "freed" }
  | { t: "level"; level: number }
  | { t: "log"; text: string; kind: "good" | "warn" }
  | { t: "muted"; muted: boolean };
