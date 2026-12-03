import { noise, tone } from "./synth";

/** Named sound effects. */
export const sfx = {
  /** Heavy arcade-button press. */
  press(): void {
    tone({ freq: 160, to: 55, dur: 0.16, type: "sine", gain: 0.35 });
    noise({ dur: 0.05, gain: 0.12, lowpass: 1200 });
  },

  /** Broken-signal glitch: chopped noise bursts + random digital bleeps. */
  glitch(seconds: number): void {
    const bursts = Math.round(seconds * 14);
    for (let i = 0; i < bursts; i++) {
      const delay = (i / bursts) * seconds + Math.random() * 0.03;
      noise({ dur: 0.03 + Math.random() * 0.06, gain: 0.08 + Math.random() * 0.1, delay, lowpass: 2000 + Math.random() * 6000 });
      if (Math.random() < 0.45) {
        const f = 200 + Math.random() * 1800;
        tone({ freq: f, to: f * (Math.random() < 0.5 ? 0.5 : 1.8), dur: 0.04 + Math.random() * 0.05, type: "square", gain: 0.05, delay });
      }
    }
  },

  /** Pop-up appearing (pitch rises with index). */
  pop(i: number): void {
    tone({ freq: 520 + i * 130, to: 980 + i * 160, dur: 0.12, type: "triangle", gain: 0.16 });
  },

  paddle(): void {
    tone({ freq: 220, to: 330, dur: 0.07, type: "triangle", gain: 0.14 });
  },

  wall(): void {
    tone({ freq: 160, dur: 0.04, type: "sine", gain: 0.08 });
  },

  /** Brick hit but not broken. */
  hit(): void {
    tone({ freq: 420, to: 300, dur: 0.06, type: "square", gain: 0.07 });
    noise({ dur: 0.04, gain: 0.06, lowpass: 3000 });
  },

  /** Brick broken: crunch, pitch rises with the streak. */
  break(streak: number): void {
    const f = 300 * Math.pow(1.06, Math.min(streak, 12));
    tone({ freq: f, to: f * 2, dur: 0.1, type: "square", gain: 0.09 });
    noise({ dur: 0.12, gain: 0.16, lowpass: 5000 });
  },

  lifeLost(): void {
    tone({ freq: 440, to: 110, dur: 0.45, type: "sawtooth", gain: 0.12 });
  },

  powerUp(): void {
    [660, 880, 1320].forEach((f, i) => tone({ freq: f, dur: 0.08, type: "triangle", gain: 0.12, delay: i * 0.05 }));
  },

  malus(): void {
    tone({ freq: 300, to: 120, dur: 0.3, type: "square", gain: 0.1 });
  },

  bossHit(): void {
    tone({ freq: 90, to: 50, dur: 0.25, type: "sawtooth", gain: 0.18 });
    noise({ dur: 0.15, gain: 0.18, lowpass: 1500 });
  },

  explode(): void {
    noise({ dur: 0.6, gain: 0.35, lowpass: 900 });
    tone({ freq: 120, to: 30, dur: 0.5, type: "sine", gain: 0.35 });
  },

  cleared(): void {
    [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: 0.16, type: "triangle", gain: 0.14, delay: i * 0.1 }));
  },
};
