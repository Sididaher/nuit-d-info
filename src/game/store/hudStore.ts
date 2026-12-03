import { create } from "zustand";
import type { Phase, PowerUpId, Summary } from "@/game/engine/types";
import type { InfectionStage } from "@/game/engine/story/infection";

export type Story = "calm" | InfectionStage;

export interface Pickup { label: string; kind: "bonus" | "malus"; at: number }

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
  set: (p) => set(p),
}));
