import { sfx } from "../audio/sfx";

export type InfectionStage = "glitch" | "infecting" | "infected";

export interface InfectionOpts {
  setStage: (s: InfectionStage) => void;
  onDone: () => void;
  reduced: boolean;
}

/** Pop-up stagger (ms) — mirrored by animation-delay in game.css. */
export const POP_STAGGER = [0, 180, 360, 540];

const GLITCH_CLASSES = ["cs-glitching", "cs-glitch-motion"];

/**
 * Intro cinematic: button press → glitch → pop-ups invade → game starts.
 * Returns a cancel function that clears timers and classes.
 */
export function runInfection({ setStage, onDone, reduced }: InfectionOpts): () => void {
  const html = document.documentElement;
  const timers: number[] = [];
  const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

  const glitchStart = 140;
  const popStart = reduced ? 450 : 850;
  const glitchEnd = reduced ? 1000 : 1900;
  const done = reduced ? 1500 : 2700;

  sfx.press();
  at(glitchStart, () => {
    setStage("glitch");
    html.classList.add("cs-glitching");
    if (!reduced) html.classList.add("cs-glitch-motion");
    sfx.glitch((glitchEnd - glitchStart) / 1000);
  });
  at(popStart, () => setStage("infecting"));
  POP_STAGGER.forEach((d, i) => at(popStart + d, () => sfx.pop(i)));
  at(glitchEnd, () => {
    html.classList.remove(...GLITCH_CLASSES);
    setStage("infected");
  });
  at(done, onDone);

  return () => {
    timers.forEach((t) => window.clearTimeout(t));
    html.classList.remove(...GLITCH_CLASSES);
  };
}
