// Public landing page intentionally keeps a single entry point to all user sections.
import Link from "next/link";
import SiteBrand from "@/components/SiteBrand";
import { ArrowRight, ChefHat, Grid2X2 } from "lucide-react";

export default function Home() {
  return <main className="cf-home cf-home-minimal">
    <header className="topbar cf-home-header">
      <SiteBrand href="/" size="large" />
      <Link className="cf-center-button" href="/centrum" aria-label="Otwórz centrum CookForever">
        <Grid2X2 size={18} />
        <span>Centrum</span>
        <ArrowRight size={15} />
      </Link>
    </header>

    <section className="hero cf-home-hero">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" />TWOJA KULINARNA PRZESTRZEŃ</div>
        <h1>Każdy smak ma<br />swoją historię.</h1>
        <p>Przepisy, kategorie, konto i aplikacja mobilna — wszystko zebrane w jednym, uporządkowanym centrum CookForever.</p>
        <div className="cf-home-points">
          <span><ChefHat size={15}/> Odkrywaj przepisy</span>
          <span><Grid2X2 size={15}/> Korzystaj z centrum</span>
          <span>🥦 CookForever Mobile</span>
        </div>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="art-glow" />
        <div className="plate"><div className="plate-inner">
          <span className="leaf leaf-one">✦</span><span className="leaf leaf-two">✦</span>
          <div className="food-center"><ChefHat size={66} strokeWidth={1.1}/></div>
        </div></div>
        <div className="floating-card card-top"><span className="mini-icon"><ChefHat size={16}/></span><span>Made to be shared</span></div>
        <div className="floating-card card-bottom"><span className="mini-icon green">🥦</span><span>Good food, good mood</span></div>
        <div className="art-caption">A WORLD OF FLAVOUR</div>
      </div>
    </section>

    <footer className="cf-home-footer">
      <SiteBrand href="/" size="small" />
      <span>CookForever 🥦 © {new Date().getFullYear()}</span>
    </footer>
  </main>;
}
