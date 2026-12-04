"use client";

import { useHud } from "@/game/store/hudStore";

/**
 * Glitch overlay + the "annoying web" pop-ups.
 * Rendered OUTSIDE [data-game-ui] on purpose: every pop-up becomes a brick.
 *  - data-group: a pop-up family; data-weak="<group>": its weak point.
 *  - The cookie banner is a boss (one big brick) whose "Refuser" button flees and deals 3 damage.
 */
export default function Infection() {
  const story = useHud((s) => s.story);
  if (story === "calm") return null;
  const glitching = story === "glitch" || story === "infecting";
  const popups = story === "infecting" || story === "infected";

  return (
    <>
      {glitching && (
        <div className="cs-glitch-fx" aria-hidden="true" data-brick-ignore>
          <div className="cs-flash" />
          <div className="cs-scan" />
          <span className="cs-bar b1" /><span className="cs-bar b2" /><span className="cs-bar b3" />
          <span className="cs-bar b4" /><span className="cs-bar b5" />
          <span className="cs-redline r1" /><span className="cs-redline r2" /><span className="cs-redline r3" />
        </div>
      )}

      {popups && (
        <div className="cs-infection" aria-live="polite">
          <aside className="cs-pop cs-ad" data-level="1" data-log="Publicité supprimée" style={{ animationDelay: "0ms" }}>
            <p className="cs-ad-title">PUB !!</p>
            <p>Félicitations, vous avez gagné !</p>
            <button type="button">Réclamer</button>
          </aside>

          <div className="cs-pop cs-newsletter" data-group="newsletter" data-level="3" data-log="Newsletter neutralisée" role="dialog" aria-label="Newsletter" style={{ animationDelay: "180ms" }}>
            <button type="button" className="cs-close" aria-label="Fermer" data-weak="newsletter">✕</button>
            <h3>Abonnez-vous à la newsletter !</h3>
            <input type="email" placeholder="votre@email.fr" aria-label="E-mail" readOnly />
            <button type="button" className="cs-yellow">Je m&apos;abonne</button>
          </div>

          <div
            className="cs-pop cs-cookies"
            data-brick
            data-brick-type="boss"
            data-hp="9"
            data-group="cookies"
            data-label="Bannière Cookies"
            data-level="2"
            data-log="Bannière cookies détruite"
            style={{ animationDelay: "360ms" }}
          >
            <p data-brick-ignore>Nous aimons les cookies 🍪 beaucoup, beaucoup trop.</p>
            <button type="button" className="cs-accept" data-brick-type="text" data-trap="cookies">Tout accepter</button>
            <button type="button" className="cs-refuse" data-weak="cookies" data-weak-dmg="3">Refuser</button>
          </div>

          <p className="cs-pop cs-toast" data-level="1" data-log="Session expirée… expulsée" style={{ animationDelay: "540ms" }}>Votre session a expiré.</p>
        </div>
      )}
    </>
  );
}
