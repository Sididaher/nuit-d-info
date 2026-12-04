"use client";

import { useEffect, type RefObject } from "react";
import type { Engine } from "@/game/engine/Engine";
import type { Summary } from "@/game/engine/types";
import { useHud } from "@/game/store/hudStore";
import { POWERUPS } from "@/game/engine/powerups/powerups";
import { LEVELS } from "@/game/engine/levels";
import { INFECT_EVENT } from "./constants";

const AUTO_REWIND_MS = 4500;

const STATE_LABEL: Record<string, string> = {
  ready: "Prêt", playing: "En cours", paused: "Pause", gameOver: "Terminé", cleared: "Terminé", rewind: "Restauration",
};

/** Full restart: page restored, then the whole story plays again (intro skipped). */
export function restartGame(engine: Engine | null): void {
  engine?.quit();
  useHud.getState().set({ story: "calm" });
  window.setTimeout(() => window.dispatchEvent(new Event(INFECT_EVENT)), 30);
}

export function formatTime(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function Hud({ engineRef }: { engineRef: RefObject<Engine | null> }) {
  const { phase, score, lives, destroyedPct, combo, powerUps, pickup, summary, level, log, muted } = useHud();
  const engine = () => engineRef.current;
  const lvl = LEVELS[level - 1] ?? LEVELS[0];
  const touch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

  return (
    <>
      {pickup && (
        <p key={pickup.at} className={`cs-pickup ${pickup.kind}`} aria-live="polite">{pickup.label}</p>
      )}
      {phase !== "rewind" && (
        <p key={`lvl-${level}`} className={`cs-level-banner${level === LEVELS.length ? " boss" : ""}`} aria-live="polite">
          <small>{level === LEVELS.length ? "Niveau final" : `Niveau ${level}`}</small>
          {lvl.name}
        </p>
      )}
      {powerUps.length > 0 && (
        <ul className="cs-powerups" aria-label="Bonus actifs">
          {powerUps.map((id) => (
            <li key={id} className={POWERUPS[id].kind}>{POWERUPS[id].label}</li>
          ))}
        </ul>
      )}

      {phase === "rewind" ? (
        <p className="cs-rewind-pill" role="status">⟲ Nettoyage du site…</p>
      ) : (
        <div className="cs-hud" role="status">
          <span className="cs-hud-item cs-hud-level" title={lvl.name}>Niv. <b>{level}</b>/{LEVELS.length} <em>{lvl.short}</em></span>
          <span className="cs-hud-item">Score <b>{score}</b>{combo > 1 && <em className="cs-combo">×{combo}</em>}</span>
          <span className="cs-hud-item cs-lives" aria-label={`${lives} vies`}>
            {"♥".repeat(Math.max(0, lives))}<i>{"♥".repeat(Math.max(0, 3 - lives))}</i>
          </span>
          <span className="cs-hud-item cs-progress" aria-label={`Site détruit à ${destroyedPct} %`}>
            <span className="cs-bar-track"><span style={{ width: `${destroyedPct}%` }} /></span><b>{destroyedPct}%</b>
          </span>
          <span className={`cs-state s-${phase}`}>{STATE_LABEL[phase] ?? ""}</span>
          <span className="cs-hud-actions">
            <button type="button" className="icon" onClick={() => engine()?.toggleMute()} aria-label={muted ? "Activer le son" : "Couper le son"} title="Son (M)">
              {muted ? "🔇" : "🔊"}
            </button>
            <button type="button" onClick={() => engine()?.togglePause()} title="Pause (Échap / P)">{phase === "paused" ? "Reprendre" : "Pause"}</button>
            <button type="button" className="ghost" onClick={() => engine()?.quit()}>Quitter</button>
          </span>
        </div>
      )}

      {log.length > 0 && phase !== "rewind" && (
        <ol className="cs-log" aria-label="Journal des événements">
          {log.map((l) => (
            <li key={l.id} className={l.kind}><b>{l.kind === "good" ? "[+]" : "[!]"}</b> {l.text}</li>
          ))}
        </ol>
      )}

      {phase === "ready" && (
        <p className="cs-hint">
          {touch
            ? "Touchez pour lancer · glissez pour déplacer la raquette"
            : "Clic ou Espace pour lancer · la souris pilote la raquette (Échap pour la libérer)"}
        </p>
      )}

      {phase === "paused" && (
        <div className="cs-modal"><div>
          <h2>Pause</h2>
          <p>Le Web pénible reprend son souffle… pas pour longtemps.</p>
          <div className="cs-modal-actions">
            <button type="button" autoFocus onClick={() => engine()?.togglePause()}>Reprendre</button>
            <button type="button" className="ghost" onClick={() => restartGame(engine())}>Recommencer</button>
            <button type="button" className="ghost" onClick={() => engine()?.quit()}>Quitter</button>
          </div>
          <p className="cs-keys">Échap / P : pause · M : son · ← → ou Q D : raquette</p>
        </div></div>
      )}

      {phase === "gameOver" && (
        <div className="cs-modal cs-over"><div>
          <p className="cs-over-icon" aria-hidden="true">✕</p>
          <h2>Le Web pénible a gagné… cette fois.</h2>
          <p>Score : <b>{score}</b> · {destroyedPct} % du site détruit · niveau {level}</p>
          <div className="cs-modal-actions">
            <button type="button" autoFocus onClick={() => engine()?.retry()}>Continuer (3 vies)</button>
            <button type="button" className="ghost" onClick={() => restartGame(engine())}>Recommencer</button>
            <button type="button" className="ghost" onClick={() => engine()?.quit()}>Quitter</button>
          </div>
        </div></div>
      )}

      {phase === "cleared" && <Cleared summary={summary} engineRef={engineRef} />}
    </>
  );
}

/** 404 screen: the annoying web is gone. Cleaning starts by itself after a few seconds. */
function Cleared({ summary, engineRef }: { summary: Summary | null; engineRef: RefObject<Engine | null> }) {
  const onRewind = () => engineRef.current?.rewind();
  useEffect(() => {
    const t = window.setTimeout(() => engineRef.current?.rewind(), AUTO_REWIND_MS);
    return () => window.clearTimeout(t);
  }, [engineRef]);

  return (
    <div className="cs-modal cs-404"><div>
      <p className="cs-404-code" aria-hidden="true">404</p>
      <h2>Web pénible introuvable</h2>
      <p>Pubs, cookies, pop-ups et « Êtes-vous sûr ? » : tout est tombé.</p>
      {summary && <Stats summary={summary} />}
      <button type="button" className="green" autoFocus onClick={onRewind}>⟲ Restaurer le site</button>
      <span className="cs-autobar" style={{ animationDuration: `${AUTO_REWIND_MS}ms` }} aria-hidden="true" />
    </div></div>
  );
}

export function Stats({ summary }: { summary: Summary }) {
  return (
    <>
      <dl className="cs-stats">
        <div><dt>Score</dt><dd>{summary.score}</dd></div>
        <div><dt>Temps</dt><dd>{formatTime(summary.seconds)}</dd></div>
        <div><dt>Meilleur combo</dt><dd>×{summary.bestCombo}</dd></div>
        <div><dt>Site détruit</dt><dd>{summary.destroyedPct}%</dd></div>
      </dl>
      <p className={summary.record ? "cs-record" : "cs-best"}>
        {summary.record ? "★ Nouveau record !" : `Record : ${summary.best}`}
      </p>
    </>
  );
}
