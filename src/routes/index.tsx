import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUpRight, Heart, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CosmicStarfield } from "@/components/cosmic-starfield";
import { CosmicEffects } from "@/components/cosmic-effects";
import { PhotoStars } from "@/components/photo-stars";
import { TotalBlack } from "@/components/total-black";
import { MemoryWall } from "@/components/memory-wall";
import { Constellations } from "@/components/constellations";
import { AdminPanel } from "@/components/admin-panel";
import GalaxyGame from "@/components/GalaxyGame";
import { useServerFn } from "@tanstack/react-start";
import { sendRsvp, listRsvp } from "@/lib/rsvp.functions";
import celestialStickers from "@/assets/celestial-stickers.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "I miei 18 anni | La mia galassia, il tuo pianeta" },
      { name: "description", content: "Sei un pianeta speciale della mia galassia: festeggiamo i miei 18 anni dal 2 al 3 gennaio 2027." },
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
  useEffect(() => {
    const tick = () => {
      const d = EVENT - Date.now();
      if (d <= 0) return setT(["000", "00", "00", "00"]);
      setT([
        String(Math.floor(d / 86400000)).padStart(3, "0"),
        String(Math.floor((d / 3600000) % 24)).padStart(2, "0"),
        String(Math.floor((d / 60000) % 60)).padStart(2, "0"),
        String(Math.floor((d / 1000) % 60)).padStart(2, "0"),
      ]);
    };
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, []);
  const labels = ["GIORNI", "ORE", "MINUTI", "SECONDI"];
  return (
    <div className="countdown">
      {labels.map((l, i) => (
        <div key={l}><span>{t ? t[i] : "--"}</span><small>{l}</small></div>
      ))}
    </div>
  );
}

function Index() {
  const [responses, setResponses] = useState<{ nome: string; presenza: string; pensierino: string }[]>([]);
  const [attending, setAttending] = useState<"si" | "no">("si");
  const [form, setForm] = useState({ nome: "", cognome: "", telefono: "", email: "", intolleranze: "", pensierino: "" });
  const [celiaco, setCeliaco] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const send = useServerFn(sendRsvp);
  const list = useServerFn(listRsvp);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => { list().then((r) => setResponses(r.items)).catch(() => {}); }, [list]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.nome.trim() || !form.cognome.trim()) return setMessage("Inserisci nome e cognome.");
    if (form.telefono.replace(/\D/g, "").length < 6) return setMessage("Inserisci un numero di telefono valido.");
    setSending(true); setMessage("");
    try {
      const r = await send({ data: { ...form, celiaco, presenza: attending } });
      if (!r.ok) { setMessage("Non sono riuscita a salvare la risposta, riprova tra poco."); return; }
      setForm({ nome: "", cognome: "", telefono: "", email: "", intolleranze: "", pensierino: "" }); setCeliaco(false); setAttending("si");
      setMessage("Risposta inviata. Grazie di cuore! ✧");
      list().then((x) => setResponses(x.items)).catch(() => {});
    } catch { setMessage("Controlla i dati inseriti e riprova."); }
    finally { setSending(false); }
  };

  return (
    <div className="space-root">
      <CosmicStarfield />
      <CosmicEffects />
      <main className="invite-container">
        <nav className="invite-nav" aria-label="Navigazione invito">
          <a className="mini-brand" href="#top"><Sparkles size={17} /> i miei diciotto</a>
          <div className="nav-links">
            <a href="#gioco">Gioco</a>
            <a href="#costellazioni">Galassia</a>
            <a href="#rsvp">Ci sarai? <ArrowUpRight size={15} /></a>
          </div>
        </nav>
        <header className="birthday-hero" id="top">
          <img className="celestial-art" src={celestialStickers} alt="" width={1536} height={1024} />
          <div className="hero-copy">
            <p className="kicker"><span>✦</span> SEI UN PIANETA SPECIALE <span>✦</span></p>
            <h1><span className="title-top">I MIEI <span className="eighteen">18</span></span><span className="title-bottom">ANNI</span></h1>
            <p className="hero-tagline">Un viaggio nella mia galassia</p>
            <p className="subtitle"><span>✧</span> 02.01.2027 <span>✧</span></p>
            <Button asChild className="cosmic-button hero-cta"><a href="#rsvp">Ci sarò <Star size={16} /></a></Button>
          </div>
        </header>

        <section className="countdown-section" aria-labelledby="countdown-title">
          <p className="section-eyebrow" id="countdown-title">CONTO ALLA ROVESCIA <span>✦</span> AL 3 GENNAIO</p>
          <Countdown />
          <a href="#details" className="scroll-cue" aria-label="Vai ai dettagli della serata"><ArrowDown size={17} /></a>
        </section>

        <div className="portrait-galaxy"><PhotoStars /></div>

        <section className="galaxy-invitation" aria-labelledby="galaxy-title">
          <p className="section-eyebrow">IL MIO UNIVERSO <span>✦</span> ANCHE TU NE FAI PARTE</p>
          <h2 id="galaxy-title">Sei stato invitato a festeggiare con me i miei 18 anni! ✨</h2>
          <div className="invitation-prose">
            <p>Tra miliardi di stelle, galassie e pianeti, ho scelto anche te per far parte del mio universo.</p>
            <p>Perché ogni persona speciale è un pianeta unico e tu sei uno di quelli che rendono la mia galassia ancora più bella.</p>
            <p>Preparati a partire per un viaggio tra le stelle: il mio diciottesimo compleanno sta per diventare un'avventura indimenticabile e non sarebbe lo stesso senza di te! 🌙💫</p>
          </div>
          <span className="invitation-sparkle" aria-hidden="true">✧</span>
        </section>

        <section className="event-section" id="details">
          <div className="section-heading"><span>✧</span><h2>La serata</h2><span>✧</span></div>
          <p className="event-date">Sabato 2 gennaio 2027 · dalle 20:00<br />si festeggia fino al 3 gennaio, senza orario di fine</p>
          <p className="description"><a href="https://maps.app.goo.gl/fzriNJHHFHa51cQz8" target="_blank" rel="noreferrer"><strong>EUFORIA Show Club</strong><br />Via Degli Agrostemmi 210 – Roma (zona Santa Palomba)</a></p>
          <div className="dress-code"><span className="dress-label">COME VESTIRSI</span><strong>NERO TOTALE</strong><span className="dress-label">+ un sorriso per tutta la serata ☺</span><span className="dress-star" aria-hidden="true">✦</span></div>
          <p className="quote">“Ogni pianeta ha la sua orbita,<br />e la tua rende speciale il mio universo.”</p>
        </section>

        <TotalBlack />

        <section className="rsvp-section" id="rsvp">
          <p className="section-eyebrow">UN SEGNALE DAL TUO PIANETA <span>✦</span></p>
          <div className="section-heading"><span>✦</span><h2>Ci sarai?</h2><span>✦</span></div>
          <p className="description">Il tuo posto nella mia galassia ti aspetta: conferma la presenza con i tuoi dati ✧</p>
          <form onSubmit={submit} className="rsvp-form" aria-label="Conferma presenza">
            <div className="two-cols">
              <div><label htmlFor="nome">Nome *</label><input id="nome" type="text" autoComplete="given-name" value={form.nome} maxLength={60} onChange={set("nome")} required /></div>
              <div><label htmlFor="cognome">Cognome *</label><input id="cognome" type="text" autoComplete="family-name" value={form.cognome} maxLength={60} onChange={set("cognome")} required /></div>
            </div>
            <label htmlFor="telefono">Telefono *</label>
            <input id="telefono" type="tel" autoComplete="tel" value={form.telefono} maxLength={25} onChange={set("telefono")} required />
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" value={form.email} maxLength={120} onChange={set("email")} />
            <fieldset><legend>Presenza</legend>
            <div className="radio-group">
              <label className={attending === "si" ? "selected" : ""}><input type="radio" name="attending" checked={attending === "si"} onChange={() => setAttending("si")} /> Ci sarò <Sparkles size={15} /></label>
              <label className={attending === "no" ? "selected" : ""}><input type="radio" name="attending" checked={attending === "no"} onChange={() => setAttending("no")} /> Non potrò esserci</label>
            </div>
            </fieldset>
            <label className="check-row"><input type="checkbox" checked={celiaco} onChange={(e) => setCeliaco(e.target.checked)} /> Sono celiaco/a</label>
            <label htmlFor="intolleranze">Altre intolleranze</label>
            <input id="intolleranze" type="text" value={form.intolleranze} maxLength={300} onChange={set("intolleranze")} />
            <label htmlFor="pensierino">Un pensierino per me</label>
            <textarea id="pensierino" placeholder="Un desiderio, un ricordo, un po’ di magia…" value={form.pensierino} maxLength={500} onChange={set("pensierino")} />
            <Button type="submit" disabled={sending} className="cosmic-button submit-button">{sending ? "Invio…" : "Invia risposta"} <Heart size={17} /></Button>
            <p id="message" role="status">{message}</p>
          </form>
        </section>

        <section className="responses-section">
          <div className="section-heading"><span>✧</span><h2>Bacheca delle risposte</h2><span>✧</span></div>
          {responses.length === 0 ? (
            <div className="empty-responses"><Heart size={24} /><p>La mia galassia aspetta i vostri primi segnali.</p></div>
          ) : (
            responses.map((r, i) => (
              <div className="guest" key={i}>
                <strong>{r.nome}</strong>
                <p>{r.presenza === "NON CI SARÒ" ? "Non potrà esserci" : "Ci sarà ✦"}</p>
                {r.pensierino && <p>“{r.pensierino}”</p>}
              </div>
            ))
          )}
        </section>

        <GalaxyGame />

        <MemoryWall />

        <Constellations />

        <AdminPanel />

        <footer><span className="footer-sparkle">✦</span><p>SEI UN PIANETA SPECIALE</p><small>I MIEI 18 ANNI · 02.01.2027</small><span className="footer-signoff">con amore, dal mio universo al tuo ♡</span>
          <nav className="venue-links" aria-label="Siti del locale">
            <a href="https://euforiashowclub.com/giulia-benvenuti/" target="_blank" rel="noreferrer">Pagina del locale</a>
            <a href="https://www.instagram.com/euforiashowclub/" target="_blank" rel="noreferrer">Instagram</a>
            <a href="https://www.facebook.com/EUFORIAShowClub" target="_blank" rel="noreferrer">Facebook</a>
            <a href="https://www.tiktok.com/@euforiashowclub" target="_blank" rel="noreferrer">TikTok</a>
            <a href="https://jottacloud.com/share/b4fd2kiursd2" target="_blank" rel="noreferrer">Album foto</a>
          </nav>
          <span className="creator-signature">BY Yng_9sliax.kiy</span>
        </footer>
      </main>
    </div>
  );
}
