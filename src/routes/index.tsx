import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowUpRight, Camera, Gamepad2, MapPin, PenLine, Sparkles } from "lucide-react";
import { MusicControls } from "@/components/music-provider";
import { Button } from "@/components/ui/button";
import { CosmicStarfield } from "@/components/cosmic-starfield";
import { CosmicEffects } from "@/components/cosmic-effects";
import { PhotoStars } from "@/components/photo-stars";
import { TotalBlack } from "@/components/total-black";
import { Constellations } from "@/components/constellations";
import cieloStellato from "@/assets/cielo-stellato.jpg";

const OFFICIAL_RSVP_URL = "https://euforiashowclub.com/giulia-benvenuti/";
const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=EUFORIA+Show+Club+Via+degli+Agrostemmi+210+Roma";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "I miei 18 anni | La mia galassia, il tuo pianeta" },
      {
        name: "description",
        content:
          "Sei un pianeta speciale della mia galassia: festeggiamo i miei 18 anni dal 2 al 3 gennaio 2027.",
      },
      { name: "theme-color", content: "#090910" },
      { property: "og:title", content: "I miei 18 anni" },
      { property: "og:description", content: "Un viaggio nella mia galassia · 2 gennaio 2027" },
      { property: "og:url", content: "/" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Index,
});

const EVENT = new Date(2027, 0, 3, 0, 0, 0).getTime();

function Countdown() {
  const [t, setT] = useState<string[] | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const tick = () => {
      const d = EVENT - Date.now();
      if (d <= 0) {
        setDone(true);
        setT(["00", "00", "00", "00"]);
        return;
      }
      setDone(false);
      setT([
        String(Math.floor(d / 86400000)).padStart(3, "0"),
        String(Math.floor((d / 3600000) % 24)).padStart(2, "0"),
        String(Math.floor((d / 60000) % 60)).padStart(2, "0"),
        String(Math.floor((d / 1000) % 60)).padStart(2, "0"),
      ]);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const labels = ["GIORNI", "ORE", "MINUTI", "SECONDI"];
  return (
    <div
      className={done ? "countdown-block is-done" : "countdown-block"}
      aria-labelledby="countdown-title"
    >
      <p className="countdown-title" id="countdown-title">
        Tempus fugit
      </p>
      <div className="countdown">
        {labels.map((l, i) => (
          <div key={l}>
            <span>{t ? t[i] : "--"}</span>
            <small>{l}</small>
          </div>
        ))}
      </div>
      <p className="countdown-caption">
        Il 3 gennaio è il giorno in cui sono nata: questo tempo che scorre è solo l'attesa. Quando
        arriverà a zero non finirà nulla, comincerà la festa — tutti insieme, in quell'istante.
      </p>
      {done && (
        <div className="countdown-finale" role="status">
          <p className="countdown-finale-title">✨ IL COUNTDOWN È TERMINATO! ✨</p>
          <p className="countdown-finale-text">
            ORA SIAMO TUTTI INSIEME: LA FESTA CONTINUA, SI BRINDA E SI FESTEGGIA FINO ALL'ULTIMO
            MOMENTO! 🌌🥂
          </p>
        </div>
      )}
    </div>
  );
}

function Index() {
  return (
    <>
      <CosmicEffects />
      <div className="space-root">
        <div className="birth-sky" aria-hidden="true">
          <img src={cieloStellato} alt="" width={1392} height={752} />
        </div>
        <CosmicStarfield />
        <PhotoStars />
        <main className="invite-container">
          <nav className="invite-nav" aria-label="Navigazione invito">
            <a className="mini-brand" href="#top">
              <Sparkles size={17} /> 03/01/2009
            </a>
            <div className="nav-links">
              <MusicControls />
              <Link to="/gioco">Gioco</Link>
              <a href="#costellazioni">Galassia</a>
              <a href={OFFICIAL_RSVP_URL} target="_blank" rel="noreferrer" className="nav-cta">
                <span className="nav-rsvp-label">Ci sarai?</span> <ArrowUpRight size={15} />
              </a>
            </div>
          </nav>
          <header className="birthday-hero" id="top">
            <div className="hero-copy">
              <h1 className="hero-invite">
                <span className="hero-invite-line">Sei stato invitato</span>
                <span className="hero-invite-middle">a festeggiare i miei</span>
                <span className="hero-invite-years">18 ANNI</span>
              </h1>
              <div className="invitation-prose">
                <p>
                  Tra miliardi di stelle, galassie e pianeti, ho scelto anche te per far parte del
                  mio universo.
                </p>
                <p>
                  Perché ogni persona speciale è un pianeta unico e tu sei uno di quelli che rendono
                  la mia galassia ancora più bella.
                </p>
                <p>
                  Preparati a partire per un viaggio tra le stelle: il mio diciottesimo compleanno
                  sta per diventare un'avventura indimenticabile e non sarebbe lo stesso senza di
                  te! 🌙💫
                </p>
              </div>
            </div>
          </header>

          <section className="bio-section" aria-labelledby="bio-title">
            <div className="my-galaxy-bio">
              <p>
                Fin da piccola, il mio sogno è sempre stato quello di diventare una{" "}
                <strong>Star</strong>: essere unica, distinguermi dagli altri e lasciare qualcosa di
                speciale in chi mi circonda.
              </p>
              <p>
                Questo sito l’ho realizzato interamente da me, pezzo dopo pezzo, mettendo un po’ di
                me in ogni dettaglio. Ogni cosa che tocchi prende vita: dalle stelle che si
                accendono a ogni tuo gesto, alle fotografie che fluttuano nell’universo, fino alla
                musica che troverai in fondo alla pagina.
              </p>
              <p>
                Tra miliardi di stelle, galassie e pianeti, ho scelto anche te per far parte del mio
                universo. Perché ogni persona speciale è un pianeta unico e tu sei uno di quelli che
                rendono la mia galassia ancora più bella.
              </p>
              <p>
                Guarda, tocca, ascolta e lasciati trasportare: questo piccolo universo racconta un
                po’ di me, dei miei sogni e delle persone che porto nel cuore. E adesso è aperto
                anche a te, perché <strong>in questa galassia fai parte della mia storia.</strong>
              </p>
              <p>
                Preparati a partire per un viaggio tra le stelle: il mio diciottesimo compleanno sta
                per trasformarsi in un’avventura indimenticabile e non sarebbe lo stesso senza di
                te!
              </p>
              <p className="my-galaxy-signoff">
                <em>Benvenuto nella mia galassia. 🌙💫</em>
              </p>
            </div>
          </section>

          <section className="galaxy-invitation" aria-labelledby="galaxy-title">
            <p className="section-eyebrow" id="galaxy-title">
              IL MIO UNIVERSO <span>✦</span> ANCHE TU NE FAI PARTE
            </p>
            <div className="invitation-facts">
              <div>
                <span className="fact-label">QUANDO</span>
                <strong>Sabato 2 gennaio 2027</strong>
                <small>Si parte alle 20:00 e si festeggia fino al 3 gennaio</small>
              </div>
              <div>
                <span className="fact-label">DOVE</span>
                <strong>EUFORIA Show Club</strong>
                <small>Via Degli Agrostemmi 210 · Roma (Santa Palomba)</small>
                <div className="fact-map">
                  <iframe
                    title="Mappa: EUFORIA Show Club, Via degli Agrostemmi 210, Roma"
                    src="https://www.openstreetmap.org/export/embed.html?bbox=12.5755%2C41.7047%2C12.5955%2C41.7147&layer=mapnik&marker=41.7097%2C12.5855"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                  <a className="fact-map-link" href={MAPS_URL} target="_blank" rel="noreferrer">
                    <MapPin size={13} /> Apri la mappa e le indicazioni
                  </a>
                </div>
              </div>
            </div>
            <Countdown />
          </section>

          <section className="rsvp-section rsvp-cta-section" id="rsvp">
            <p className="section-eyebrow">
              LA CONFERMA <span>✦</span> SUL SITO UFFICIALE
            </p>
            <div className="section-heading">
              <span>✦</span>
              <h2>E tu ci sarai?</h2>
              <span>✦</span>
            </div>
            <div className="section-jump">
              <Link className="jump-button" to="/gioco">
                <Gamepad2 size={15} aria-hidden="true" /> Vai al gioco
              </Link>
              <Link className="jump-button" to="/ricordi">
                <PenLine size={15} aria-hidden="true" /> Pensieri e ricordi
              </Link>
              <Link className="jump-button" to="/foto">
                <Camera size={15} aria-hidden="true" /> Foto della serata
              </Link>
            </div>
            <div className="rsvp-cta-card">
              <p className="rsvp-cta-lead">
                La conferma della presenza si fa sulla pagina ufficiale di EUFORIA Show Club: lì
                scrivi il tuo nome, dici se ci sarai e il locale organizza posti e cena.
              </p>
              <p className="rsvp-cta-note">
                Bastano trenta secondi: nella pagina del locale scegli la serata e lasci i tuoi
                dati.
              </p>
              <Button asChild className="cosmic-button rsvp-cta-button">
                <a href={OFFICIAL_RSVP_URL} target="_blank" rel="noreferrer">
                  Conferma sul sito ufficiale <ArrowUpRight size={16} />
                </a>
              </Button>
              <p className="rsvp-cta-privacy">La conferma è raccolta direttamente dal locale.</p>
            </div>
          </section>

          <section className="star-boards-section" aria-labelledby="star-boards-title">
            <div className="section-heading">
              <span>✦</span>
              <h2 id="star-boards-title">La mia galassia</h2>
              <span>✦</span>
            </div>
            <div className="star-boards">
              <Link className="star-board" to="/gioco">
                <Gamepad2 size={24} aria-hidden="true" />
                <span>Gioca</span>
                <small>Completa la missione e accendi la tua stella</small>
              </Link>
              <Link className="star-board" to="/ricordi">
                <PenLine size={24} aria-hidden="true" />
                <span>Pensieri e ricordi</span>
                <small>Lascia un pensiero nella galassia</small>
              </Link>
              <Link className="star-board" to="/foto">
                <Camera size={24} aria-hidden="true" />
                <span>Foto della serata</span>
                <small>L'album della festa</small>
              </Link>
            </div>
          </section>

          <TotalBlack />

          <Constellations />

          <footer>
            <span className="footer-sparkle">✦</span>
            <p>SEI UN PIANETA SPECIALE</p>
            <small>03/01/2009 · 02.01.2027</small>
            <span className="footer-signoff">con amore, dal mio universo al tuo ♡</span>
            <nav className="venue-links" aria-label="Siti del locale">
              <a
                href="https://euforiashowclub.com/giulia-benvenuti/"
                target="_blank"
                rel="noreferrer"
              >
                Pagina del locale
              </a>
              <a href="https://www.instagram.com/euforiashowclub/" target="_blank" rel="noreferrer">
                Instagram
              </a>
              <a href="https://www.facebook.com/EUFORIAShowClub" target="_blank" rel="noreferrer">
                Facebook
              </a>
              <a href="https://www.tiktok.com/@euforiashowclub" target="_blank" rel="noreferrer">
                TikTok
              </a>
            </nav>
            <span className="creator-signature">BY IG yng_9sliax.kiy</span>
          </footer>
        </main>
      </div>
    </>
  );
}
