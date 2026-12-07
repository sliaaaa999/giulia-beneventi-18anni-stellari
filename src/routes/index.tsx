import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeftRight, ArrowUpRight, ChevronLeft, ChevronRight, Heart, Images, Sparkles, Star, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CosmicStarfield } from "@/components/cosmic-starfield";
import { CosmicEffects } from "@/components/cosmic-effects";
import { PhotoStars } from "@/components/photo-stars";
import { TotalBlack } from "@/components/total-black";
import { Constellations } from "@/components/constellations";
import GalaxyGame from "@/components/GalaxyGame";
import { useServerFn } from "@tanstack/react-start";
import { listRsvp, sendRsvp } from "@/lib/rsvp.functions";
import cieloStellato from "@/assets/cielo-stellato.jpg";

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
  const [done, setDone] = useState(false);
  useEffect(() => {
    const tick = () => {
      const d = EVENT - Date.now();
      if (d <= 0) { setDone(true); setT(["00", "00", "00", "00"]); return; }
      setDone(false);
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
    <div className={done ? "countdown-block is-done" : "countdown-block"} aria-labelledby="countdown-title">
      <p className="countdown-title" id="countdown-title">Tempus fugit</p>
      <div className="countdown">
        {labels.map((l, i) => (
          <div key={l}><span>{t ? t[i] : "--"}</span><small>{l}</small></div>
        ))}
      </div>
      <p className="countdown-caption">
        Il 3 gennaio è il giorno in cui sono nata, e questo tempo che scorre è solo l'attesa. Quando arriverà a zero non finirà nulla: comincerà la festa, tutti insieme, proprio nell'istante in cui il conto si esaurisce.
      </p>
      {done && (
        <div className="countdown-finale" role="status">
          <p className="countdown-finale-title">✨ IL COUNTDOWN È TERMINATO! ✨</p>
          <p className="countdown-finale-text">ORA SIAMO TUTTI INSIEME: LA FESTA CONTINUA, SI BRINDA E SI FESTEGGIA FINO ALL'ULTIMO MOMENTO! 🌌🥂</p>
        </div>
      )}
    </div>
  );
}

const CATEGORIES = {
  oggi: [
    "TCe_5FuG9sA",
    "6Qt0IM02deM",
    "ttoqi-MDuoo",
    "ExCS0MKxKNA",
    "QpmmbEtvhaQ",
    "OV0WF9LNZfs",
    "eUHWqWuaCmk",
    "PGikxKbDP8U",
    "5QqS8SllR1g",
  ],
  vecchie: ["r13F93W1w0Q", "ThGCZN1HPbE", "gvhycbsyX8k", "tdh1KUasYsU", "dWxQr-t2DhU"],
} as const;
type MusicCategory = keyof typeof CATEGORIES;
const CATEGORY_KEY = "canzone18:categoria";
const MUSIC_KEY = "canzone18:indice";
const tracksOf = (category: MusicCategory): readonly string[] => CATEGORIES[category];
const trackAt = (category: MusicCategory, index: number): string => tracksOf(category)[index] ?? tracksOf(category)[0]!;

type YouTubePlayer = {
  playVideo: () => void;
  mute: () => void;
  unMute: () => void;
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  destroy: () => void;
};

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: string | HTMLElement,
        options: {
          height?: string;
          width?: string;
          videoId?: string;
          host?: string;
          playerVars?: Record<string, string | number>;
          events?: { onStateChange?: (event: { data: number }) => void };
        },
      ) => YouTubePlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApi: Promise<void> | null = null;
function loadYouTubeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (!youtubeApi) {
    youtubeApi = new Promise((resolve) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        resolve();
      };
      const poll = window.setInterval(() => {
        if (window.YT?.Player) {
          window.clearInterval(poll);
          resolve();
        }
      }, 200);
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        document.head.appendChild(script);
      }
    });
  }
  return youtubeApi;
}

/** Sceglie un indice diverso dall'ultima visita (o il successivo quando finisce un brano). */
function pickTrack(category: MusicCategory, current = -1, advance = false): number {
  const tracks = tracksOf(category);
  let last = current;
  if (last < 0) {
    try {
      last = Number(localStorage.getItem(`${MUSIC_KEY}:${category}`) ?? "-1");
    } catch {
      last = -1;
    }
  }
  const pool = tracks.map((_, index) => index).filter((index) => index !== last);
  const index = advance && current >= 0 ? (current + 1) % tracks.length : (pool[Math.floor(Math.random() * pool.length)] ?? 0);
  try {
    localStorage.setItem(`${MUSIC_KEY}:${category}`, String(index));
  } catch {
    /* storage non disponibile */
  }
  return index;
}

/** Ultima categoria scelta, così ognuno ritrova il proprio gusto. */
function readCategory(): MusicCategory {
  try {
    return localStorage.getItem(CATEGORY_KEY) === "vecchie" ? "vecchie" : "oggi";
  } catch {
    return "oggi";
  }
}

function Index() {
  const [attending, setAttending] = useState<"si" | "no">("si");
  const [form, setForm] = useState({ nome: "", cognome: "", telefono: "", email: "", intolleranze: "", pensierino: "" });
  const [celiaco, setCeliaco] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [dediche, setDediche] = useState<{ nome: string; pensierino: string }[]>([]);
  const send = useServerFn(sendRsvp);
  const list = useServerFn(listRsvp);

  const loadDediche = () => {
    list()
      .then((result) => setDediche(result.items.filter((item) => item.pensierino.trim())))
      .catch(() => {});
  };
  useEffect(() => {
    loadDediche();
  }, [list]);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const musicHostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const trackRef = useRef(0);
  const [musicReady, setMusicReady] = useState(false);
  const [musicState, setMusicState] = useState<"idle" | "playing" | "muted">("idle");
  const [trackIndex, setTrackIndex] = useState(0);
  const [trackTitle, setTrackTitle] = useState("");
  const [category, setCategory] = useState<MusicCategory>("oggi");
  const categoryRef = useRef<MusicCategory>("oggi");

  useEffect(() => {
    let alive = true;
    const initialCategory = readCategory();
    categoryRef.current = initialCategory;
    setCategory(initialCategory);
    const start = pickTrack(initialCategory);
    trackRef.current = start;
    setTrackIndex(start);
    loadYouTubeApi().then(() => {
      const host = musicHostRef.current;
      if (!alive || !host || !window.YT?.Player) return;
      const mount = document.createElement("div");
      host.appendChild(mount);
      playerRef.current = new window.YT.Player(mount, {
        height: "1",
        width: "1",
        videoId: trackAt(initialCategory, start),
        host: "https://www.youtube-nocookie.com",
        playerVars: { autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, rel: 0 },
        events: {
          onStateChange: (event) => {
            if (event.data !== 0) return;
            const next = pickTrack(categoryRef.current, trackRef.current, true);
            trackRef.current = next;
            setTrackIndex(next);
            playerRef.current?.loadVideoById(trackAt(categoryRef.current, next));
          },
        },
      });
      setMusicReady(true);
    });
    return () => {
      alive = false;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, []);

  const toggleMusic = () => {
    const player = playerRef.current;
    if (!player) return;
    if (musicState === "muted") {
      player.unMute();
      setMusicState("playing");
      return;
    }
    if (musicState === "idle") {
      player.unMute();
      player.playVideo();
      setMusicState("playing");
      return;
    }
    player.mute();
    setMusicState("muted");
  };

  useEffect(() => {
    let alive = true;
    const id = trackAt(category, trackIndex);
    fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://youtu.be/${id}`)}&format=json`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { title?: string } | null) => {
        if (alive) setTrackTitle(data?.title ?? "");
      })
      .catch(() => {
        if (alive) setTrackTitle("");
      });
    return () => {
      alive = false;
    };
  }, [category, trackIndex]);

  const changeTrack = (direction: number) => {
    const total = tracksOf(category).length;
    const next = (trackIndex + direction + total) % total;
    trackRef.current = next;
    setTrackIndex(next);
    const player = playerRef.current;
    if (!player) return;
    if (musicState === "idle") player.cueVideoById(trackAt(category, next));
    else player.loadVideoById(trackAt(category, next));
  };

  const switchCategory = () => {
    const next: MusicCategory = category === "oggi" ? "vecchie" : "oggi";
    categoryRef.current = next;
    setCategory(next);
    try {
      localStorage.setItem(CATEGORY_KEY, next);
    } catch {
      /* storage non disponibile */
    }
    const index = pickTrack(next);
    trackRef.current = index;
    setTrackIndex(index);
    const player = playerRef.current;
    if (!player) return;
    if (musicState === "idle") player.cueVideoById(trackAt(next, index));
    else player.loadVideoById(trackAt(next, index));
  };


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
      loadDediche();
    } catch { setMessage("Non sono riuscita a salvare la risposta sul foglio. Riprova tra poco."); }
    finally { setSending(false); }
  };

  return (
    <div className="space-root">
      <div className="birth-sky" aria-hidden="true"><img src={cieloStellato} alt="" width={1392} height={752} /></div>
      <CosmicStarfield />
      <PhotoStars />
      <CosmicEffects />
      <div ref={musicHostRef} className="music-audio" aria-hidden="true" />
      <main className="invite-container">
        <nav className="invite-nav" aria-label="Navigazione invito">
          <a className="mini-brand" href="#top"><Sparkles size={17} /> 03/01/2009</a>
          <div className="nav-links">
            <div className="music-player" role="group" aria-label="Canzoni della festa">
              <button
                type="button"
                className="music-skip"
                onClick={() => changeTrack(-1)}
                disabled={!musicReady}
                aria-label="Canzone precedente"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className={`music-toggle${musicState === "muted" ? " is-muted" : ""}`}
                onClick={toggleMusic}
                disabled={!musicReady}
                aria-pressed={musicState === "muted"}
                aria-label={
                  musicState === "muted"
                    ? "Riattiva l’audio della canzone"
                    : musicState === "playing"
                      ? "Muta la canzone"
                      : "Ascolta la canzone"
                }
              >
                {musicState === "muted" ? <VolumeX size={15} /> : <Volume2 size={15} />}
                <span>{musicState === "muted" ? "Muto" : "Musica"}</span>
              </button>
              <button
                type="button"
                className="music-skip"
                onClick={() => changeTrack(1)}
                disabled={!musicReady}
                aria-label="Canzone successiva"
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                className="music-cat"
                onClick={switchCategory}
                disabled={!musicReady}
                aria-label={`Cambia categoria: ora ${category === "oggi" ? "canzoni di oggi" : "canzoni vecchie"}`}
                title="Passa da canzoni vecchie a canzoni di oggi"
              >
                <ArrowLeftRight size={12} />
                <span>{category === "oggi" ? "OGGI" : "VECCHIE"}</span>
              </button>
            </div>
            <span className="music-now" aria-live="polite">{trackTitle || `${category === "oggi" ? "Canzone di oggi" : "Canzone vecchia"} ${trackIndex + 1} di ${tracksOf(category).length}`}</span>
            <a href="#gioco">Gioco</a>
            <a href="#costellazioni">Galassia</a>
            <a href="#rsvp"><span className="nav-rsvp-label">Ci sarai?</span> <ArrowUpRight size={15} /></a>
          </div>
        </nav>
        <header className="birthday-hero" id="top">
          <div className="hero-copy">
            <p className="arcade-tag">✦ ARCADE ✦</p>
            <p className="interactive-note">✦ Super interattivo: tocca tutto, clicca e scorri — ogni gesto accende una stella ✦</p>
            <h1 className="hero-invite">
              <span className="hero-invite-line">Sei stato invitato</span>
              <span className="hero-invite-middle">a festeggiare i miei</span>
              <span className="hero-invite-years">18 anni</span>
            </h1>
            <div className="invitation-prose">
              <p>Tra miliardi di stelle, galassie e pianeti, ho scelto anche te per far parte del mio universo.</p>
              <p>Perché ogni persona speciale è un pianeta unico e tu sei uno di quelli che rendono la mia galassia ancora più bella.</p>
              <p>Preparati a partire per un viaggio tra le stelle: il mio diciottesimo compleanno sta per diventare un'avventura indimenticabile e non sarebbe lo stesso senza di te! 🌙💫</p>
            </div>
          </div>
        </header>

        <section className="galaxy-invitation" aria-labelledby="galaxy-title">
          <p className="section-eyebrow" id="galaxy-title">IL MIO UNIVERSO <span>✦</span> ANCHE TU NE FAI PARTE</p>
          <div className="invitation-facts">
            <div>
              <span className="fact-label">QUANDO</span>
              <strong>Sabato 2 gennaio 2027</strong>
              <small>Dalle 20:00, si festeggia fino al 3 gennaio</small>
            </div>
            <div>
              <span className="fact-label">DOVE</span>
              <strong>EUFORIA Show Club</strong>
              <small>Via Degli Agrostemmi 210 · Roma (Santa Palomba)</small>
              <a className="fact-link" href="https://euforiashowclub.com/giulia-benvenuti/" target="_blank" rel="noreferrer">Pagina ufficiale della serata <ArrowUpRight size={13} /></a>
            </div>
          </div>
          <Countdown />
        </section>

        <section className="event-section" id="details">
          <div className="dress-code">
            <span className="dress-label">COME VESTIRSI</span>
            <strong>TOTAL BLACK</strong>
            <span className="dress-note">Elegante o casual, come preferisci: l'unica regola è che tutto sia nero. Il resto lo mettono le stelle ✨</span>
            <span className="dress-label">+ un sorriso per tutta la serata ☺</span>
            <span className="dress-star" aria-hidden="true">✦</span>
          </div>
          <Button asChild className="cosmic-button hero-cta dress-cta"><a href="#rsvp">Ci sarò <Star size={16} /></a></Button>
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
            <p className="rsvp-privacy">I tuoi dati vengono salvati in modo privato nel foglio della festa: telefono, email e intolleranze non sono mai visibili sul sito.</p>
          </form>
        </section>

        <GalaxyGame />

        <Constellations />

        <section className="dedications-section" aria-labelledby="dedications-title">
          <p className="section-eyebrow">PAROLE DALLA GALASSIA <span>✦</span></p>
          <div className="section-heading"><span>✦</span><h2 id="dedications-title">Dediche per Giulia</h2><span>✦</span></div>
          <p className="dedications-intro">I messaggi più belli lasciati nel modulo, raccolti qui in fondo.</p>
          {dediche.length === 0 ? (
            <p className="dedications-empty">Ancora nessuna dedica: scrivine una nel modulo qui sopra ✧</p>
          ) : (
            <ul className="dedications-list">
              {dediche.map((item, index) => (
                <li key={`${item.nome}-${index}`}>
                  <p>“{item.pensierino}”</p>
                  <span>— {item.nome}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="album-section" aria-labelledby="album-title">
          <p className="section-eyebrow">I RICORDI DELLA SERATA <span>✦</span></p>
          <div className="album-card">
            <span className="album-icon" aria-hidden="true"><Images size={28} /></span>
            <h2 id="album-title">Album foto</h2>
            <p>Saranno qui tutte le foto che vi servono della serata.</p>
            <Button asChild className="cosmic-button album-cta">
              <a href="https://jottacloud.com/share/b4fd2kiursd2" target="_blank" rel="noreferrer">Apri l&apos;album <ArrowUpRight size={16} /></a>
            </Button>
          </div>
        </section>

        <footer><span className="footer-sparkle">✦</span><p>SEI UN PIANETA SPECIALE</p><small>03/01/2009 · 02.01.2027</small><span className="footer-signoff">con amore, dal mio universo al tuo ♡</span>
          <nav className="venue-links" aria-label="Siti del locale">
            <a href="https://euforiashowclub.com/giulia-benvenuti/" target="_blank" rel="noreferrer">Pagina del locale</a>
            <a href="https://www.instagram.com/euforiashowclub/" target="_blank" rel="noreferrer">Instagram</a>
            <a href="https://www.facebook.com/EUFORIAShowClub" target="_blank" rel="noreferrer">Facebook</a>
            <a href="https://www.tiktok.com/@euforiashowclub" target="_blank" rel="noreferrer">TikTok</a>
          </nav>
          <span className="creator-signature">BY Yng_9sliax.kiy</span>
        </footer>
      </main>
    </div>
  );
}
