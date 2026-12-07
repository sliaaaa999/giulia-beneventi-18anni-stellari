import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, ArrowUpRight, Camera, ChevronLeft, ChevronRight, Gamepad2, Images, MapPin, PenLine, Sparkles, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CosmicStarfield } from "@/components/cosmic-starfield";
import { CosmicEffects } from "@/components/cosmic-effects";
import { PhotoStars } from "@/components/photo-stars";
import { TotalBlack } from "@/components/total-black";
import { Constellations } from "@/components/constellations";
import GalaxyGame from "@/components/GalaxyGame";
import { EntryGate } from "@/components/entry-gate";
import { useServerFn } from "@tanstack/react-start";
import { listPensieri } from "@/lib/pensieri.functions";
import { PensieriForm } from "@/components/pensieri-form";
import cieloStellato from "@/assets/cielo-stellato.jpg";

const OFFICIAL_RSVP_URL = "https://euforiashowclub.com/giulia-benvenuti/";
const ALBUM_URL = "https://jottacloud.com/share/b4fd2kiursd2";
const MAPS_URL = "https://www.google.com/maps/search/?api=1&query=EUFORIA+Show+Club+Via+degli+Agrostemmi+210+Roma";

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
        Il 3 gennaio è il giorno in cui sono nata: questo tempo che scorre è solo l'attesa. Quando arriverà a zero non finirà nulla, comincerà la festa — tutti insieme, in quell'istante.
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
  vecchie: [
    "r13F93W1w0Q",
    "ThGCZN1HPbE",
    "gvhycbsyX8k",
    "tdh1KUasYsU",
    "dWxQr-t2DhU",
    "_XAJNSyUWkE",
    "86oCF-40DYM",
    "YlncQ5wSSfg",
    "R3Wf53M_YRM",
  ],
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
  const [dediche, setDediche] = useState<{ nome: string; pensierino: string }[]>([]);
  const list = useServerFn(listPensieri);

  const loadDediche = () => {
    list()
      .then((result) => setDediche(result.items.filter((item) => item.pensierino.trim())))
      .catch(() => {});
  };
  useEffect(() => {
    loadDediche();
  }, [list]);

  const musicHostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const trackRef = useRef(0);
  const [musicReady, setMusicReady] = useState(false);
  const [musicState, setMusicState] = useState<"idle" | "playing" | "muted">("idle");
  const [trackIndex, setTrackIndex] = useState(0);
  const [entered, setEntered] = useState(false);
  const enteredRef = useRef(false);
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
      const chosen = trackAt(categoryRef.current, trackRef.current);
      const player = playerRef.current;
      if (player && chosen !== trackAt(initialCategory, start)) player.loadVideoById(chosen);
      if (player && enteredRef.current) {
        player.unMute();
        player.playVideo();
        setMusicState("playing");
      }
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


  const enterSite = ({ category: nextCategory, index: nextIndex }: { category: MusicCategory; index: number }) => {
    enteredRef.current = true;
    setEntered(true);
    categoryRef.current = nextCategory;
    setCategory(nextCategory);
    trackRef.current = nextIndex;
    setTrackIndex(nextIndex);
    try {
      localStorage.setItem(CATEGORY_KEY, nextCategory);
      localStorage.setItem(`${MUSIC_KEY}:${nextCategory}`, String(nextIndex));
    } catch {
      /* storage non disponibile */
    }
    const player = playerRef.current;
    if (player) {
      player.loadVideoById(trackAt(nextCategory, nextIndex));
      player.unMute();
      player.playVideo();
      setMusicState("playing");
    }
    window.scrollTo(0, 0);
  };

  return (
    <>
      <CosmicEffects className={entered ? undefined : "fx-front"} />
      {!entered && <EntryGate tracks={CATEGORIES} onEnter={enterSite} />}
      <div className="space-root">
      <div className="birth-sky" aria-hidden="true"><img src={cieloStellato} alt="" width={1392} height={752} /></div>
      <CosmicStarfield />
      <PhotoStars />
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
                aria-label={`Cambia categoria: ora ${category === "oggi" ? "Canzoni di oggi" : "Canzoni vecchie"}`}
                title="Passa da canzoni vecchie a canzoni di oggi"
              >
                <ArrowLeftRight size={12} />
                <span>{category === "oggi" ? "OGGI" : "VECCHIE"}</span>
              </button>
            </div>
            <a href="#gioco">Gioco</a>
            <a href="#costellazioni">Galassia</a>
            <a href={OFFICIAL_RSVP_URL} target="_blank" rel="noreferrer" className="nav-cta"><span className="nav-rsvp-label">Ci sarai?</span> <ArrowUpRight size={15} /></a>
          </div>
        </nav>
        <header className="birthday-hero" id="top">
          <div className="hero-copy">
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
              <small>Si parte alle 20:00 e si festeggia fino al 3 gennaio</small>
            </div>
            <div>
              <span className="fact-label">DOVE</span>
              <strong>EUFORIA Show Club</strong>
              <small>Via Degli Agrostemmi 210 · Roma (Santa Palomba)</small>
              <a className="fact-link" href="https://euforiashowclub.com/giulia-benvenuti/" target="_blank" rel="noreferrer">Pagina ufficiale della serata <ArrowUpRight size={13} /></a>
              <div className="fact-map">
                <iframe
                  title="Mappa: EUFORIA Show Club, Via degli Agrostemmi 210, Roma"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=12.5755%2C41.7047%2C12.5955%2C41.7147&layer=mapnik&marker=41.7097%2C12.5855"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <a className="fact-map-link" href={MAPS_URL} target="_blank" rel="noreferrer"><MapPin size={13} /> Apri la mappa e le indicazioni</a>
              </div>
            </div>
          </div>
          <nav className="star-boards" aria-label="Scorciatoie della festa">
            <a className="star-board" href="#gioco">
              <Gamepad2 size={20} aria-hidden="true" />
              <span>Gioco</span>
              <small>La sfida delle stelle</small>
            </a>
            <a className="star-board" href="#pensieri">
              <PenLine size={20} aria-hidden="true" />
              <span>Dediche</span>
              <small>Pensieri e ricordi</small>
            </a>
            <a className="star-board" href={ALBUM_URL} target="_blank" rel="noreferrer">
              <Camera size={20} aria-hidden="true" />
              <span>Foto</span>
              <small>Della serata, dal fotografo</small>
            </a>
          </nav>
          <Countdown />
        </section>

        <TotalBlack />

        <section className="rsvp-section rsvp-cta-section" id="rsvp">
          <p className="section-eyebrow">LA CONFERMA <span>✦</span> SUL SITO UFFICIALE</p>
          <div className="section-heading"><span>✦</span><h2>E tu ci sarai?</h2><span>✦</span></div>
          <div className="section-jump">
            <a className="jump-button" href="#gioco"><Gamepad2 size={15} aria-hidden="true" /> Vai al gioco</a>
            <a className="jump-button" href="#pensieri"><PenLine size={15} aria-hidden="true" /> Pensieri e ricordi</a>
          </div>
          <div className="rsvp-cta-card">
            <p className="rsvp-cta-lead">La conferma della presenza si fa sulla pagina ufficiale di EUFORIA Show Club: lì scrivi il tuo nome, dici se ci sarai e il locale organizza posti e cena.</p>
            <p className="rsvp-cta-note">Bastano trenta secondi: nella pagina del locale scegli la serata e lasci i tuoi dati.</p>
            <Button asChild className="cosmic-button rsvp-cta-button">
              <a href={OFFICIAL_RSVP_URL} target="_blank" rel="noreferrer">Conferma sul sito ufficiale <ArrowUpRight size={16} /></a>
            </Button>
            <p className="rsvp-cta-privacy">La conferma è raccolta direttamente dal locale.</p>
          </div>
        </section>

        <section className="pensieri-section" id="pensieri" aria-labelledby="pensieri-title">
          <p className="section-eyebrow">UN PENSIERO PER ME <span>✦</span></p>
          <h2 className="pensieri-title" id="pensieri-title">Hai da scrivermi qualche pensiero o ricordo?</h2>
          <div className="pensieri-card">
            <PensieriForm onSent={loadDediche} />
          </div>
        </section>

        <GalaxyGame />

        <section className="dedications-section" aria-labelledby="dedications-title">
          <p className="section-eyebrow">PAROLE DALLA GALASSIA <span>✦</span></p>
          <div className="section-heading"><span>✦</span><h2 id="dedications-title">Dediche per Giulia</h2><span>✦</span></div>
          <p className="dedications-intro">I pensieri che mi avete lasciato, raccolti qui in fondo.</p>
          {dediche.length === 0 ? (
            <p className="dedications-empty">Ancora nessuna dedica ✧</p>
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
              <a href={ALBUM_URL} target="_blank" rel="noreferrer">Apri l&apos;album <ArrowUpRight size={16} /></a>
            </Button>
          </div>
        </section>

        <Constellations />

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
    </>
  );
}
