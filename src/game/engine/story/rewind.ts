import { tone } from "../audio/synth";

export interface RewindOpts {
  /** Broken elements in break order; replayed backwards. */
  elements: HTMLElement[];
  reduced: boolean;
  onDone: () => void;
}

/** Total duration budget (ms) whatever the number of elements. */
export const REWIND_BUDGET = 2600;

export function rewindInterval(n: number): number {
  return n <= 1 ? 0 : Math.min(140, REWIND_BUDGET / n);
}

/**
 * The ending: every broken element flies back into place, last broken first,
 * with a rising "rewind" sound. Returns a cancel function.
 */
export function playRewind({ elements, reduced, onDone }: RewindOpts): () => void {
  const timers: number[] = [];
  const list = [...elements].reverse();
  const step = rewindInterval(list.length);

  list.forEach((el, i) => {
    timers.push(window.setTimeout(() => {
      el.style.visibility = "";
      if (!reduced && el.animate) {
        const dx = (Math.random() - 0.5) * 500;
        const dy = 300 + Math.random() * 300;
        const rot = (Math.random() - 0.5) * 120;
        el.animate(
          [
            { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(0.2)`, opacity: 0 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 520, easing: "cubic-bezier(0.2, 1.3, 0.4, 1)" },
        );
      }
      const f = 220 * Math.pow(1.04, i);
      tone({ freq: f, to: f * 1.5, dur: 0.07, type: "triangle", gain: 0.08 });
    }, i * step));
  });
  timers.push(window.setTimeout(onDone, list.length * step + 700));

  return () => timers.forEach((t) => window.clearTimeout(t));
}
