import BigButton from "@/components/BigButton";

export default function Home() {
  return (
    <div className="site">
      <header className="topnav">
        <a href="#" className="logo">CodePulse</a>
        <nav aria-label="Navigation principale">
          <ul>
            <li><a href="#">Accueil</a></li>
            <li><a href="#">À propos</a></li>
            <li><a href="#">Contact</a></li>
          </ul>
        </nav>
      </header>

      <main className="hero">
        <div className="hero-text">
          <p className="eyebrow">En ligne · 0 cookie, 0 pop-up</p>
          <h1 className="glitch-title" data-text="Un site propre, calme et parfaitement stable.">
            Un site propre, calme et parfaitement stable.
          </h1>
          <p className="lead">Tout fonctionne. Rien ne peut mal tourner. À condition de ne pas toucher au bouton.</p>
        </div>
        <BigButton />
      </main>
    </div>
  );
}
