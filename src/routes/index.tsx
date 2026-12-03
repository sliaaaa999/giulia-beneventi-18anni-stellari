import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUpRight, Camera, Facebook, Heart, Instagram, MessageCircle, Music2, Phone, Sparkles, Star, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CosmicStarfield } from "@/components/cosmic-starfield";
import celestialStickers from "@/assets/celestial-stickers.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "my 18th birthday | A Night Among the Stars" },
      { name: "description", content: "Una notte speciale sotto le stelle. 2 gennaio 2027." },
      { name: "theme-color", content: "#090910" },
      { property: "og:title", content: "my 18th birthday" },
      { property: "og:description", content: "A Night Among the Stars · 2 gennaio 2027" },
      { property: "og:url", content: "/" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Index,
});

type Resp = { name: string; attending: "yes" | "no"; count: number; note: string; date: string };
const STORAGE_KEY = "my18BirthdayResponses";
const EVENT = new Date(2027, 0, 2, 0, 0, 0).getTime();

const LINKS = [
  { label: "La pagina della festa", hint: "Euforia Show Club", href: "https://euforiashowclub.com/giulia-benvenuti/", icon: <Sparkles size={18} /> },
  { label: "Album foto e video", hint: "Tutto il materiale", href: "https://jottacloud.com/share/b4fd2kiursd2", icon: <Camera size={18} /> },
  { label: "Quanti siamo", hint: "La bacheca degli invitati", href: "#bacheca", icon: <Users size={18} /> },
  { label: "Facebook", hint: "Euforia Show Club", href: "https://www.facebook.com/EUFORIAShowClub", icon: <Facebook size={18} /> },
  { label: "Instagram", hint: "@euforiashowclub", href: "https://www.instagram.com/euforiashowclub/", icon: <Instagram size={18} /> },
  { label: "TikTok", hint: "@euforiashowclub", href: "https://www.tiktok.com/@euforiashowclub?_r=1&_t=ZN-95LdhtUFbiJ", icon: <Music2 size={18} /> },
  { label: "WhatsApp", hint: "Scrivici per info", href: "https://wa.me/393342388823?text=Ciao%2C%20ho%20visto%20l%27invito%20di%20Giulia%2C%20posso%20avere%20informazioni%3F", icon: <MessageCircle size={18} /> },
  { label: "Chiama", hint: "+39 334 238 8823", href: "tel:+393342388823", icon: <Phone size={18} /> },
];

function getResponses(): Resp[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}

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
  const [responses, setResponses] = useState<Resp[]>([]);
  const [attending, setAttending] = useState<"yes" | "no">("yes");
  const [name, setName] = useState("");
  const [count, setCount] = useState("1");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => { setResponses(getResponses()); }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim().slice(0, 80);
    if (!n) return setMessage("Inserisci il tuo nome.");
    const c = attending === "yes" ? Number(count) : 0;
    if (attending === "yes" && (!Number.isInteger(c) || c < 1 || c > 10))
      return setMessage("Inserisci un numero valido di persone (1–10).");
    const next = [...getResponses(), { name: n, attending, count: c, note: note.trim().slice(0, 500), date: new Date().toLocaleString("it-IT") }];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setResponses(next); setName(""); setCount("1"); setNote(""); setAttending("yes");
      setMessage("Risposta salvata. Grazie di cuore! ✧");
    } catch { setMessage("Impossibile salvare la risposta."); }
  };

  const attendingCount = responses.reduce((s, r) => s + (r.attending === "yes" ? r.count : 0), 0);

  return (
    <div className="space-root">
      <CosmicStarfield />
      <main className="invite-container">
        <nav className="invite-nav" aria-label="Navigazione invito">
          <a className="mini-brand" href="#top"><Sparkles size={17} /> my eighteen</a>
          <div className="nav-links">
            <a href="#bacheca">Quanti siamo</a>
            <a href="#rsvp">Ci sarai? <ArrowUpRight size={15} /></a>
          </div>
        </nav>
        <header className="birthday-hero" id="top">
          <img className="celestial-art" src={celestialStickers} alt="" width={1536} height={1024} />
          <div className="hero-copy">
            <p className="kicker"><span>✦</span> YOU ARE THE STAR <span>✦</span></p>
            <h1><span className="title-top">MY <span className="eighteen">18<sup>TH</sup></span></span><span className="title-bottom">BIRTHDAY</span></h1>
            <p className="hero-tagline">A night among the stars</p>
            <p className="subtitle"><span>✧</span> 02.01.2027 <span>✧</span></p>
            <Button asChild className="cosmic-button hero-cta"><a href="#rsvp">Ci sarò <Star size={16} /></a></Button>
          </div>
        </header>

        <section className="countdown-section" aria-labelledby="countdown-title">
          <p className="section-eyebrow" id="countdown-title">COUNTDOWN <span>✦</span> THE PARTY IS GETTING CLOSER</p>
          <Countdown />
          <a href="#details" className="scroll-cue" aria-label="Vai ai dettagli della serata"><ArrowDown size={17} /></a>
        </section>

        <section className="event-section" id="details">
          <div className="section-heading"><span>✧</span><h2>La serata</h2><span>✧</span></div>
          <p className="event-date">Sabato 2 gennaio 2027 · dalle 20:00</p>
          <p className="description"><a href="https://maps.app.goo.gl/fzriNJHHFHa51cQz8" target="_blank" rel="noreferrer"><strong>EUFORIA Show Club</strong><br />Via Degli Agrostemmi 210 – Roma (zona Santa Palomba)</a></p>
          <div className="dress-code"><span className="dress-label">DRESS CODE</span><strong>NERO TOTALE</strong><span className="dress-label">+ un sorriso per tutta la serata ☺</span><span className="dress-star" aria-hidden="true">✦</span></div>
          <p className="quote">“Stanotte brilliamo insieme,<br />perché ogni stella merita il suo cielo.”</p>
        </section>

        <section className="links-section" id="links" aria-labelledby="links-title">
          <div className="section-heading" id="links-title"><span>✦</span><h2>I link della serata</h2><span>✦</span></div>
          <p className="description">Tutti i posti utili dove guardare, scrivere e scoprire di più ✧</p>
          <div className="links-grid">
            {LINKS.map((l) => (
              <a key={l.label} className="link-card" href={l.href}
                target={l.href.startsWith("#") || l.href.startsWith("tel:") ? undefined : "_blank"}
                rel={l.href.startsWith("#") || l.href.startsWith("tel:") ? undefined : "noreferrer"}>
                {l.icon}
                <span>{l.label}</span>
                <small>{l.hint}</small>
              </a>
            ))}
          </div>
        </section>

        <section className="rsvp-section" id="rsvp">
          <p className="section-eyebrow">A LITTLE NOTE FROM YOU <span>✦</span></p>
          <div className="section-heading"><span>✦</span><h2>Ci sarai?</h2><span>✦</span></div>
          <p className="description">Fammi sapere se ci sarai ✧</p>
          <form onSubmit={submit} className="rsvp-form" aria-label="RSVP">
            <label htmlFor="name">Nome e cognome</label>
            <input id="name" type="text" placeholder="Il tuo nome tra le stelle" autoComplete="name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} required />
            <fieldset><legend>Presenza</legend>
            <div className="radio-group">
              <label className={attending === "yes" ? "selected" : ""}><input type="radio" name="attending" checked={attending === "yes"} onChange={() => setAttending("yes")} /> Ci sarò <Sparkles size={15} /></label>
              <label className={attending === "no" ? "selected" : ""}><input type="radio" name="attending" checked={attending === "no"} onChange={() => setAttending("no")} /> Non potrò esserci</label>
            </div>
            </fieldset>
            {attending === "yes" && (
              <>
                <label htmlFor="count">Numero di persone</label>
                <input id="count" type="number" min={1} max={10} value={count} onChange={(e) => setCount(e.target.value)} />
              </>
            )}
            <label htmlFor="note">Un pensierino per me</label>
            <textarea id="note" placeholder="Un desiderio, un ricordo, un po’ di magia…" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
            <Button type="submit" className="cosmic-button submit-button">Invia risposta <Heart size={17} /></Button>
            <p id="message" role="status">{message}</p>
          </form>
        </section>

        <section className="responses-section" id="bacheca">
          <div className="section-heading"><span>✧</span><h2>Bacheca delle risposte</h2><span>✧</span></div>
          {responses.length > 0 && (
            <p className="headcount">✦ {attendingCount === 1 ? "Siamo in 1" : `Siamo in ${attendingCount}`} ✦</p>
          )}
          {responses.length === 0 ? (
            <div className="empty-responses"><Heart size={24} /><p>Nessuna risposta ancora.</p></div>
          ) : (
            [...responses].reverse().map((r, i) => (
              <div className="guest" key={i}>
                <strong>{r.name}</strong>
                <p>{r.attending === "yes" ? `Presente · ${r.count} ${r.count === 1 ? "persona" : "persone"}` : "Non potrà esserci"}</p>
                {r.note && <p>“{r.note}”</p>}
              </div>
            ))
          )}
        </section>

        <footer><span className="footer-sparkle">✦</span><p>YOU ARE THE STAR</p><small>MY 18TH BIRTHDAY · 02.01.2027</small><span className="footer-signoff">with love, under the stars ♡</span></footer>
      </main>
    </div>
  );
}
