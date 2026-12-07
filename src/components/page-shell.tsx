import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { CosmicStarfield } from "@/components/cosmic-starfield";
import { CosmicEffects } from "@/components/cosmic-effects";
import cieloStellato from "@/assets/cielo-stellato.jpg";

type Props = {
  eyebrow: string;
  title: string;
  children: ReactNode;
};

/** Pagina a sé: cielo, stelle e la X in alto a destra per tornare all'invito. */
export function PageShell({ eyebrow, title, children }: Props) {
  return (
    <div className="space-root subpage">
      <div className="birth-sky" aria-hidden="true"><img src={cieloStellato} alt="" width={1392} height={752} /></div>
      <CosmicStarfield />
      <CosmicEffects />
      <Link to="/" className="page-close" aria-label="Chiudi e torna all'invito">
        <X size={20} aria-hidden="true" />
      </Link>
      <main className="invite-container subpage-container">
        <p className="section-eyebrow">{eyebrow}</p>
        <h1 className="subpage-title">{title}</h1>
        {children}
      </main>
    </div>
  );
}
