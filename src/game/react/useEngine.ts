"use client";

import { useEffect, useRef, type RefObject } from "react";
import { Engine } from "@/game/engine/Engine";
import { LOG_SIZE, useHud } from "@/game/store/hudStore";
import { START_EVENT } from "./constants";

/** Creates the engine on the canvas, wires EventBus → HUD store, and cleans everything on unmount. */
export function useEngine(canvasRef: RefObject<HTMLCanvasElement | null>): RefObject<Engine | null> {
  const engineRef = useRef<Engine | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new Engine(canvas);
    engineRef.current = engine;
    const set = useHud.getState().set;
    // Dev-only handle for debugging in DevTools.
    if (process.env.NODE_ENV !== "production") (window as unknown as { __casse?: Engine }).__casse = engine;

    let logId = 0;
    const off = engine.events.on((e) => {
      switch (e.t) {
        case "phase": set({ phase: e.phase }); break;
        case "score": set({ score: e.score, combo: e.combo }); break;
        case "life": set({ lives: e.lives }); break;
        case "progress": set({ destroyedPct: e.destroyedPct }); break;
        case "powerUps": set({ powerUps: e.active }); break;
        case "pickup": set({ pickup: { label: e.label, kind: e.kind, at: performance.now() } }); break;
        case "summary": set({ summary: e.summary }); break;
        case "freed": set({ freed: true }); break;
        case "level": set({ level: e.level }); break;
        case "muted": set({ muted: e.muted }); break;
        case "log": {
          const line = { id: ++logId, text: e.text, kind: e.kind };
          set({ log: [...useHud.getState().log, line].slice(-LOG_SIZE) });
          break;
        }
      }
    });

    const start = () => engine.start();
    window.addEventListener(START_EVENT, start);

    return () => {
      window.removeEventListener(START_EVENT, start);
      off();
      engine.destroy();
      engineRef.current = null;
      set({ phase: "idle" });
    };
  }, [canvasRef]);

  return engineRef;
}
