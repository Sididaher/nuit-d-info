import BigButton from "@/components/BigButton";

const perks = ["Rapide", "Accessible", "Sans traqueur"];
const clients = ["Nova", "Atlas", "Orbit", "Pixel", "Lumen"];

export default function Home() {
  return (
    <div className="site">
      <header className="topnav">
        <a href="#" className="logo">CodePulse</a>
        <nav aria-label="Navigation principale">
          <ul>
            <li><a href="#">Accueil</a></li>
            <li><a href="#">Services</a></li>
            <li><a href="#">À propos</a></li>
            <li><a href="#">Contact</a></li>
          </ul>
        </nav>
        <div className="nav-tools">
          <input type="search" className="search" placeholder="Rechercher…" aria-label="Rechercher sur le site" />
          <button type="button" className="btn-ghost">Se connecter</button>
        </div>
      </header>

      <main className="hero">
        <div className="hero-text">
          <h1 className="glitch-title" data-text="Un site propre, calme et parfaitement stable.">
            Un site propre, calme et parfaitement stable.
          </h1>
          <p className="lead">Tout fonctionne. Rien ne peut mal tourner. À condition de ne pas toucher au bouton.</p>
          <div className="cta-row">
            <button type="button" className="btn-primary">Découvrir nos services</button>
            <a href="#" className="link-arrow">Nous contacter →</a>
          </div>
          <ul className="perks" aria-label="Nos engagements">
            {perks.map((p) => <li key={p}>{p}</li>)}
          </ul>
        </div>
        <BigButton />
      </main>

      <section className="clients" aria-label="Ils nous font confiance">
        <p>Ils nous font confiance</p>
        <ul>
          {clients.map((c) => <li key={c}>{c}</li>)}
        </ul>
      </section>
    </div>
  );
}
