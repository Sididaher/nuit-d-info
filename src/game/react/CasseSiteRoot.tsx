"use client";

import { useEffect, useRef } from "react";
import { useHud } from "@/game/store/hudStore";
import { runInfection } from "@/game/engine/story/infection";
import { INFECT_EVENT, START_EVENT } from "./constants";
import { useEngine } from "./useEngine";
import Infection from "./Infection";
import Hud from "./Hud";

/** Story + game shell: button → glitch → pop-ups → brick-breaker on the real page. */
export default function CasseSiteRoot() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useEngine(canvasRef);
  const phase = useHud((s) => s.phase);
  const active = phase !== "idle";
  const freed = useHud((s) => s.freed);
  const summary = useHud((s) => s.summary);

  useEffect(() => {
    let cancel: (() => void) | null = null;
    const onInfect = () => {
      const s = useHud.getState();
      if (s.story !== "calm" || s.phase !== "idle") return;
      s.set({ freed: false, summary: null });
      cancel = runInfection({
        setStage: (story) => useHud.getState().set({ story }),
        onDone: () => window.dispatchEvent(new Event(START_EVENT)),
        reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
    };
    // Konami code: ↑ ↑ ↓ ↓ ← → ← → B A
    const konami = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
    let k = 0;
    const onKey = (e: KeyboardEvent) => {
      if (useHud.getState().phase !== "idle") return;
      const key = e.key.toLowerCase();
      k = key === konami[k] ? k + 1 : key === konami[0] ? 1 : 0;
      if (k === konami.length) { k = 0; onInfect(); }
    };
    window.addEventListener(INFECT_EVENT, onInfect);
    window.addEventListener("keydown", onKey);
    // ?play = demo link: runs the whole story on load.
    const auto = new URLSearchParams(window.location.search).has("play") ? window.setTimeout(onInfect, 600) : 0;
    return () => {
      window.clearTimeout(auto);
      window.removeEventListener(INFECT_EVENT, onInfect);
      window.removeEventListener("keydown", onKey);
      cancel?.();
    };
  }, []);

  // When the game ends (back to idle), the site is "cured": pop-ups disappear.
  const wasActive = useRef(false);
  useEffect(() => {
    if (phase !== "idle") wasActive.current = true;
    else if (wasActive.current) {
      wasActive.current = false;
      useHud.getState().set({ story: "calm", score: 0, destroyedPct: 0, combo: 1, lives: 3, powerUps: [], pickup: null });
    }
  }, [phase]);

  return (
    <>
      <Infection />
      <div data-game-ui>
        <canvas
          ref={canvasRef}
          className={`cs-canvas${active ? " is-active" : ""}`}
          aria-hidden={!active}
          aria-label="Zone de jeu Casse-site"
        />
        {active && <Hud engineRef={engineRef} />}
      </div>
      {freed && !active && (
        <div className="cs-modal cs-freed" role="dialog" aria-label="Site libéré"><div>
          <h2 className="cs-free">Site libéré ✓</h2>
          <p>0 cookie · 0 pop-up · 0 « Êtes-vous sûr ? »</p>
          {summary && <p className="cs-freed-score">Score final <b>{summary.score}</b>{summary.record && " · ★ record"}</p>}
          <button type="button" className="green" onClick={() => window.dispatchEvent(new Event(INFECT_EVENT))}>Rejouer</button>
          <button type="button" className="ghost" onClick={() => useHud.getState().set({ freed: false })}>Fermer</button>
        </div></div>
      )}
    </>
  );
}
