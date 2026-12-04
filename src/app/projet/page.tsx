import type { Metadata } from "next";
import Link from "next/link";
import { BEHAVIORS } from "@/game/engine/bricks/behaviors";
import { POWERUPS } from "@/game/engine/powerups/powerups";
import { HYDRA_TOTAL } from "@/game/engine/bosses/confirmHydra";
import { TRAP_COOKIES } from "@/game/engine/bricks/cookieTrap";
import type { BrickType, PowerUpId } from "@/game/engine/types";
import "@/styles/projet.css";

export const metadata: Metadata = {
  title: "Le projet — Casse-site · CodePulse",
  description: "« Le Web Pénible doit tomber » : un casse-briques où chaque élément du site est une brique. Défi Capgemini, Nuit de l'Info 2026.",
};

const why = [
  { i: "💥", t: "Se défouler", p: "Transformer une frustration universelle en plaisir de jeu : chaque pop-up détruite est une petite revanche." },
  { i: "🔍", t: "Ouvrir les yeux", p: "Faire reconnaître les « dark patterns » : le gros « Tout accepter » est un piège, le petit « Refuser » est le point faible." },
  { i: "🌱", t: "Montrer l'exemple", p: "Le site lui-même est calme, rapide, accessible et sans traqueur : c'est le Web que l'on retrouve à la fin." },
];

const acts = [
  { n: "01", t: "Calme", p: "Un site propre, sobre, en plein écran. Un seul gros bouton… qu'il ne faut surtout pas toucher." },
  { n: "02", t: "Glitch", p: "Clic. L'écran se déchire : RGB décalé, lignes de balayage, titre découpé. L'URL devient codepulse.app/?infected." },
  { n: "03", t: "Infection", p: "Pub, newsletter, bannière cookies, « session expirée » : le Web pénible envahit la page. Chaque élément devient une brique." },
  { n: "04", t: "Libération", p: "Boss final « Êtes-vous sûr ? », écran 404, puis le Rewind : le site se reconstruit à l'envers, propre. 0 cookie, 0 pop-up." },
];

const bricks: { type: BrickType; tag: string; d: string }[] = [
  { type: "text", tag: "<p>", d: "Ses lettres s'envolent une à une." },
  { type: "heading", tag: "<h1>…<h3>", d: "Solide, explose en lettres et secoue l'écran." },
  { type: "image", tag: "<img>", d: "Volumineuse, éclate en gros fragments." },
  { type: "button", tag: "<button>", d: "Fuit la balle ! Lâche toujours un bonus." },
  { type: "link", tag: "<a>", d: "Ouvre un nouvel onglet… une nouvelle balle." },
  { type: "nav", tag: "<nav>", d: "La structure : très résistante." },
  { type: "input", tag: "<input>", d: "Chaos : renvoie la balle n'importe où." },
  { type: "boss", tag: "pop-up", d: "Barre de vie, point faible, se déplace." },
];

const powerDesc: Record<PowerUpId, string> = {
  displayNone: "La balle traverse tout pendant 5 s.",
  important: "Raquette géante pendant 10 s.",
  notFound404: "Le prochain impact fait exploser tout autour.",
  multiball: "Chaque balle se dédouble.",
  ctrlZ: "Malus : le dernier élément cassé revient.",
};

const enemies = [
  { t: "Bannière cookies", tag: "Boss · 9 PV", p: `Son point faible : le petit « Refuser » (−3 PV). Le gros « Tout accepter » est un piège : la bannière se soigne et ${TRAP_COOKIES} mini-cookies envahissent la page.` },
  { t: "Newsletter", tag: "Pop-up", p: "Casser la croix ✕ fait tomber toute la fenêtre d'un coup." },
  { t: "Pub « PUB !! »", tag: "Pop-up", p: "Clignote, insiste, et finit en miettes comme les autres." },
  { t: "« Êtes-vous sûr ? »", tag: "Boss final", p: `Une hydre : chaque boîte de dialogue détruite se divise en deux plus petites. ${HYDRA_TOTAL} fenêtres à fermer pour de bon.` },
];

const tech = [
  ["Next.js 15 · export statique", "100 % frontend, aucun serveur : hébergeable partout."],
  ["Moteur TypeScript pur", "Zéro React dans la boucle de jeu : 120 mises à jour/s à pas fixe."],
  ["Le vrai DOM", "Le moteur scanne la page réelle : chaque élément visible devient une brique."],
  ["Collisions balayées", "Cercle contre rectangle, sans effet tunnel même à grande vitesse."],
  ["Son procédural", "Web Audio : tous les sons sont synthétisés, aucun fichier audio."],
  ["Page restaurée", "Quitter ou finir rend la page exactement comme avant."],
  ["Accessible", "Clavier complet, pause auto si l'onglet est caché, prefers-reduced-motion respecté."],
  ["Testé", "Physique, bonus, boss et pièges couverts par des tests unitaires (Vitest)."],
];

const controls = [
  ["Souris / doigt", "déplacer la raquette"],
  ["← →", "déplacer au clavier"],
  ["Clic / Espace", "lancer la balle"],
  ["Échap", "pause"],
  ["↑↑↓↓←→←→ B A", "lancer le jeu sans le bouton"],
];

export default function Projet() {
  return (
    <div className="pj">
      <header className="pj-top">
        <Link href="/" className="logo">CodePulse</Link>
        <nav aria-label="Navigation du projet">
          <Link href="/">← Le site</Link>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full reload on purpose: ?play is read when the game mounts */}
          <a className="pj-cta" href="/?play">Lancer la démo ▶</a>
        </nav>
      </header>

      <main>
        <section className="pj-hero">
          <p className="eyebrow">Défi Capgemini « Casse-site » · Nuit de l&apos;Info 2026</p>
          <h1>Le Web Pénible <span>doit tomber.</span></h1>
          <p className="lead">
            Un casse-briques où la page elle-même est le niveau. Cookies, pop-ups, pubs et « Êtes-vous sûr ? » ont infecté le site :
            cassez-les tous, puis regardez le site se reconstruire, enfin propre.
          </p>
        </section>

        <section aria-labelledby="h-pourquoi">
          <h2 id="h-pourquoi">Pourquoi ce projet ?</h2>
          <p className="pj-why-lead">
            Bannières cookies, pop-ups, « Êtes-vous sûr ? » : on les ferme des dizaines de fois par jour, souvent sans lire.
            Plutôt que de subir ce Web pénible, nous avons voulu le casser — littéralement.
          </p>
          <div className="pj-grid pj-why">
            {why.map((w) => (
              <article key={w.t} className="pj-card"><span className="pj-why-icon" aria-hidden="true">{w.i}</span><h3>{w.t}</h3><p>{w.p}</p></article>
            ))}
          </div>
        </section>

        <section aria-labelledby="h-actes">
          <h2 id="h-actes">L&apos;histoire en 4 actes</h2>
          <ol className="pj-acts">
            {acts.map((a) => (
              <li key={a.n}><b>{a.n}</b><h3>{a.t}</h3><p>{a.p}</p></li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="h-briques">
          <h2 id="h-briques">Chaque balise a sa personnalité</h2>
          <div className="pj-table" role="table" aria-label="Comportement des briques">
            <div role="row" className="pj-row head">
              <span role="columnheader">Élément</span><span role="columnheader">PV</span><span role="columnheader">Points</span><span role="columnheader">Comportement</span>
            </div>
            {bricks.map((b) => (
              <div role="row" className="pj-row" key={b.type}>
                <span role="cell"><code>{b.tag}</code></span>
                <span role="cell">{BEHAVIORS[b.type].defaults.hp}</span>
                <span role="cell">{BEHAVIORS[b.type].defaults.points}</span>
                <span role="cell">{b.d}</span>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="h-ennemis">
          <h2 id="h-ennemis">Les ennemis du Web pénible</h2>
          <div className="pj-grid">
            {enemies.map((e) => (
              <article key={e.t} className="pj-card"><small>{e.tag}</small><h3>{e.t}</h3><p>{e.p}</p></article>
            ))}
          </div>
        </section>

        <section aria-labelledby="h-bonus">
          <h2 id="h-bonus">Bonus… et malus</h2>
          <ul className="pj-power">
            {Object.values(POWERUPS).map((p) => (
              <li key={p.id} className={p.kind}><code>{p.label}</code><span>{powerDesc[p.id]}</span></li>
            ))}
          </ul>
          <p className="pj-note">Combo jusqu&apos;à ×8 en enchaînant les casses · la balle accélère à chaque brique · meilleur score gardé dans le navigateur.</p>
        </section>

        <section aria-labelledby="h-tech">
          <h2 id="h-tech">Sous le capot</h2>
          <dl className="pj-grid pj-tech">
            {tech.map(([t, d]) => (<div key={t} className="pj-card"><dt>{t}</dt><dd>{d}</dd></div>))}
          </dl>
        </section>

        <section aria-labelledby="h-ctrl">
          <h2 id="h-ctrl">Commandes</h2>
          <dl className="pj-controls">
            {controls.map(([k, v]) => (<div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>))}
          </dl>
        </section>

        <section className="pj-end">
          <h2>Prêt à tout casser ?</h2>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full reload on purpose: ?play is read when the game mounts */}
          <a className="pj-cta big" href="/?play">Lancer la démo ▶</a>
        </section>
      </main>

      <footer className="pj-foot">Équipe <b>CodePulse</b> · Nuit de l&apos;Info 2026 · Défi Capgemini « Casse-site »</footer>
    </div>
  );
}
