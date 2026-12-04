"use client";

import { useEffect, useRef } from "react";
import { useHud } from "@/game/store/hudStore";
import { runInfection } from "@/game/engine/story/infection";
import { INFECT_EVENT, START_EVENT } from "./constants";
import { useEngine } from "./useEngine";
import Infection from "./Infection";
import Hud, { Stats } from "./Hud";

let introSeen = false; // the "how to play" card is shown once per visit

/** Story + game shell: button → glitch → pop-ups → brick-breaker on the real page. */
export default function CasseSiteRoot() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useEngine(canvasRef);
  const phase = useHud((s) => s.phase);
  const active = phase !== "idle";
  const freed = useHud((s) => s.freed);
  const summary = useHud((s) => s.summary);
  const intro = useHud((s) => s.intro);
  const play = () => {
    introSeen = true;
    useHud.getState().set({ intro: false });
    window.dispatchEvent(new Event(START_EVENT));
  };

  useEffect(() => {
    let cancel: (() => void) | null = null;
    const onInfect = () => {
      const s = useHud.getState();
      if (s.story !== "calm" || s.phase !== "idle") return;
      s.set({ freed: false, summary: null });
      cancel = runInfection({
        setStage: (story) => useHud.getState().set({ story }),
        onDone: () => {
          if (introSeen) window.dispatchEvent(new Event(START_EVENT));
          else useHud.getState().set({ intro: true });
        },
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
      useHud.getState().set({ story: "calm", score: 0, destroyedPct: 0, combo: 1, lives: 3, powerUps: [], pickup: null, log: [] });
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
        {intro && !active && (
          <div className="cs-modal cs-intro" role="dialog" aria-labelledby="cs-intro-title"><div>
            <p className="cs-intro-kicker">CodePulse · Casse-site</p>
            <h2 id="cs-intro-title">Un site Web parfait… jusqu&apos;à ce que vous cliquiez.</h2>
            <p>Les publicités, les cookies et les fenêtres intrusives ont envahi la page. <b>Détruisez-les pour restaurer le Web !</b></p>
            <ol className="cs-steps">
              <li><span aria-hidden="true">↔</span>Déplacez la raquette<small>souris, doigt ou ← →</small></li>
              <li><span aria-hidden="true">●</span>Lancez la balle<small>clic, tap ou Espace</small></li>
              <li><span aria-hidden="true">💥</span>Détruisez le site<small>chaque élément est une brique</small></li>
              <li><span aria-hidden="true">♥</span>Gardez vos vies<small>3 balles, pas une de plus</small></li>
            </ol>
            <p className="cs-levels-line">Point faible des cookies : le petit « Refuser » · boss final : « Êtes-vous sûr ? »</p>
            <button type="button" className="cs-play" autoFocus onClick={play}>Jouer ▶</button>
          </div></div>
        )}
      </div>
      {freed && !active && (
        <div className="cs-modal cs-freed" role="dialog" aria-label="Site libéré"><div>
          <p className="cs-freed-badge" aria-hidden="true">✓</p>
          <h2 className="cs-free">Félicitations ! Vous avez libéré le Web.</h2>
          <p>Site restauré : 0 cookie · 0 pop-up · 0 « Êtes-vous sûr ? »</p>
          {summary && <Stats summary={summary} />}
          <button type="button" className="green" onClick={() => window.dispatchEvent(new Event(INFECT_EVENT))}>Rejouer</button>
          <button type="button" className="ghost" onClick={() => useHud.getState().set({ freed: false })}>Fermer</button>
        </div></div>
      )}
    </>
  );
}
