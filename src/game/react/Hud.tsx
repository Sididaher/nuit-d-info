"use client";

import type { RefObject } from "react";
import type { Engine } from "@/game/engine/Engine";
import { useHud } from "@/game/store/hudStore";
import { POWERUPS } from "@/game/engine/powerups/powerups";

export default function Hud({ engineRef }: { engineRef: RefObject<Engine | null> }) {
  const { phase, score, lives, destroyedPct, combo, powerUps, pickup, summary } = useHud();
  const engine = () => engineRef.current;

  return (
    <>
      {pickup && (
        <p key={pickup.at} className={`cs-pickup ${pickup.kind}`} aria-live="polite">{pickup.label}</p>
      )}
      {powerUps.length > 0 && (
        <ul className="cs-powerups" aria-label="Bonus actifs">
          {powerUps.map((id) => (
            <li key={id} className={POWERUPS[id].kind}>{POWERUPS[id].label}</li>
          ))}
        </ul>
      )}
      {phase === "rewind" && <p className="cs-rewind-pill" role="status">⟲ Reconstruction du site…</p>}
      {phase !== "rewind" && (
      <div className="cs-hud" role="status">
        <span className="cs-hud-item">Score <b>{score}</b>{combo > 1 && <em className="cs-combo">×{combo}</em>}</span>
        <span className="cs-hud-item" aria-label={`${lives} vies`}>{"●".repeat(Math.max(0, lives))}<i>{"○".repeat(Math.max(0, 3 - lives))}</i></span>
        <span className="cs-hud-item">Site détruit <b>{destroyedPct}%</b></span>
        <span className="cs-hud-actions">
          <button type="button" onClick={() => engine()?.togglePause()}>{phase === "paused" ? "Reprendre" : "Pause"}</button>
          <button type="button" onClick={() => engine()?.quit()}>Quitter</button>
        </span>
      </div>
      )}

      {phase === "ready" && <p className="cs-hint">Clic ou Espace pour lancer · souris ou ← → pour bouger · Échap pour la pause</p>}

      {phase === "paused" && (
        <div className="cs-modal"><div>
          <h2>Pause</h2>
          <p>Le site respire un peu… pas pour longtemps.</p>
          <button type="button" onClick={() => engine()?.togglePause()}>Reprendre</button>
          <button type="button" className="ghost" onClick={() => engine()?.quit()}>Quitter</button>
        </div></div>
      )}

      {phase === "gameOver" && (
        <div className="cs-modal"><div>
          <h2>Le site a gagné… cette fois.</h2>
          <p>Score : {score} · {destroyedPct}% détruit</p>
          <button type="button" onClick={() => engine()?.retry()}>Réessayer</button>
          <button type="button" className="ghost" onClick={() => engine()?.quit()}>Abandonner</button>
        </div></div>
      )}

      {phase === "cleared" && (
        <div className="cs-modal cs-404"><div>
          <p className="cs-404-code" aria-hidden="true">404</p>
          <h2>Site introuvable</h2>
          <p>Vous avez tout cassé. Même « Êtes-vous sûr ? ».</p>
          {summary && (
            <dl className="cs-stats">
              <div><dt>Score</dt><dd>{summary.score}</dd></div>
              <div><dt>Détruit</dt><dd>{summary.destroyedPct}%</dd></div>
              <div><dt>Temps</dt><dd>{formatTime(summary.seconds)}</dd></div>
              <div><dt>Meilleur combo</dt><dd>×{summary.bestCombo}</dd></div>
            </dl>
          )}
          {summary && (
            <p className={summary.record ? "cs-record" : "cs-best"}>
              {summary.record ? "★ Nouveau record !" : `Record : ${summary.best}`}
            </p>
          )}
          <button type="button" className="green" onClick={() => engine()?.rewind()}>⟲ Reconstruire le site</button>
        </div></div>
      )}
    </>
  );
}

function formatTime(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
