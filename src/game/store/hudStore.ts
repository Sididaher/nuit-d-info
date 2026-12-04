import { create } from "zustand";
import type { Phase, PowerUpId, Summary } from "@/game/engine/types";
import type { InfectionStage } from "@/game/engine/story/infection";

export type Story = "calm" | InfectionStage;

export interface Pickup { label: string; kind: "bonus" | "malus"; at: number }
export interface LogLine { id: number; text: string; kind: "good" | "warn" }

export const LOG_SIZE = 4;

export interface HudState {
  story: Story;
  phase: Phase;
  score: number;
  lives: number;
  destroyedPct: number;
  combo: number;
  powerUps: PowerUpId[];
  pickup: Pickup | null;
  summary: Summary | null; // end-of-game stats (404 screen, freed screen)
  freed: boolean; // rewind finished: "Site libéré" screen
  level: number;
  log: LogLine[];
  muted: boolean;
  intro: boolean; // "how to play" card before the first game
  set: (p: Partial<Omit<HudState, "set">>) => void;
}

export const useHud = create<HudState>((set) => ({
  story: "calm",
  phase: "idle",
  score: 0,
  lives: 3,
  destroyedPct: 0,
  combo: 1,
  powerUps: [],
  pickup: null,
  summary: null,
  freed: false,
  level: 1,
  log: [],
  muted: false,
  intro: false,
  set: (p) => set(p),
}));
