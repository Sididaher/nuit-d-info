import Link from "next/link";
import BigButton from "@/components/BigButton";
import UrlPill from "@/components/UrlPill";

const cards = [
  { n: 1, t: "Accessible", p: "Lisible au clavier comme au lecteur d'écran." },
  { n: 2, t: "Rapide", p: "Des pages statiques qui s'affichent en un éclair." },
  { n: 3, t: "Sobre", p: "Zéro traqueur. Enfin… pour l'instant." },
];

export default function Home() {
  return (
    <div className="screen">
      <div className="browser">
        <div className="browser-bar">
          <UrlPill />
          <span className="dots" aria-hidden="true"><i /><i /><i /></span>
        </div>

        <div className="browser-body">
          <nav className="topnav" aria-label="Navigation principale">
            <a href="#" className="logo">CodePulse</a>
            <ul>
              <li><a href="#">Accueil</a></li>
              <li><Link href="/projet/">Le projet</Link></li>
              <li><a href="#">L&apos;équipe</a></li>
            </ul>
          </nav>

          <section className="hero">
            <div className="hero-text">
              <p className="eyebrow">Nuit de l&apos;Info 2026 · en ligne</p>
              <h1 className="glitch-title" data-text="Un site propre, calme et parfaitement stable.">
                Un site propre, calme et parfaitement stable.
              </h1>
              <p className="lead">Une nuit, une équipe, un défi national. Tout fonctionne. Rien ne peut mal tourner. À condition de ne pas toucher au bouton.</p>
            </div>
            <BigButton />
          </section>

          <section className="cards" aria-label="Nos principes">
            {cards.map((c) => (
              <article key={c.t} className="card">
                <h3><span className="num">{c.n}</span>{c.t}</h3>
                <p>{c.p}</p>
              </article>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
