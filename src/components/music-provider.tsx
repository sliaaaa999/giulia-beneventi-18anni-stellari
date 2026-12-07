import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowLeftRight, ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";

export type MusicCategory = "oggi" | "vecchie";

export const MUSIC_TRACKS: Record<MusicCategory, readonly string[]> = {
  oggi: [
    "gUDT17J--5A",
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
    "gvhycbsyX8k",
    "r13F93W1w0Q",
    "ThGCZN1HPbE",
    "tdh1KUasYsU",
    "dWxQr-t2DhU",
    "_XAJNSyUWkE",
    "86oCF-40DYM",
    "YlncQ5wSSfg",
    "R3Wf53M_YRM",
  ],
};

const CATEGORY_KEY = "canzone18:categoria";
const MUSIC_KEY = "canzone18:indice";
const tracksOf = (category: MusicCategory): readonly string[] => MUSIC_TRACKS[category];
const trackAt = (category: MusicCategory, index: number): string =>
  tracksOf(category)[index] ?? tracksOf(category)[0]!;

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
          events?: {
            onReady?: () => void;
            onStateChange?: (event: { data: number }) => void;
          };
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
  const index =
    advance && current >= 0
      ? (current + 1) % tracks.length
      : (pool[Math.floor(Math.random() * pool.length)] ?? 0);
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

type MusicState = "idle" | "playing" | "muted";

type MusicContextValue = {
  category: MusicCategory;
  trackIndex: number;
  trackTitle: string;
  musicReady: boolean;
  musicState: MusicState;
  changeTrack: (direction: number) => void;
  toggleMusic: () => void;
  switchCategory: () => void;
  enterWith: (choice: { category: MusicCategory; index: number }) => void;
};

const MusicContext = createContext<MusicContextValue | null>(null);

/**
 * Il lettore musicale vive nel layout radice: così la musica continua
 * quando si passa dal gioco, dai ricordi o dalle foto.
 */
export function MusicProvider({ children }: { children: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const trackRef = useRef(0);
  const enteredRef = useRef(false);
  const startedRef = useRef(false);
  const pendingStartRef = useRef(false);
  const categoryRef = useRef<MusicCategory>("oggi");
  const [musicReady, setMusicReady] = useState(false);
  const [musicState, setMusicState] = useState<MusicState>("idle");
  const [trackIndex, setTrackIndex] = useState(0);
  const [trackTitle, setTrackTitle] = useState("");
  const [category, setCategory] = useState<MusicCategory>("oggi");

  useEffect(() => {
    let alive = true;
    const initialCategory = readCategory();
    categoryRef.current = initialCategory;
    setCategory(initialCategory);
    // All'ingresso parte sempre il primo brano della categoria (Giulia di Gabry Ponte per "oggi").
    const start = 0;
    try {
      localStorage.setItem(`${MUSIC_KEY}:${initialCategory}`, "0");
    } catch {
      /* storage non disponibile */
    }
    trackRef.current = start;
    setTrackIndex(start);
    loadYouTubeApi().then(() => {
      const host = hostRef.current;
      if (!alive || !host || !window.YT?.Player) return;
      const mount = document.createElement("div");
      host.appendChild(mount);
      playerRef.current = new window.YT.Player(mount, {
        height: "200",
        width: "200",
        videoId: trackAt(initialCategory, start),
        host: "https://www.youtube-nocookie.com",
        playerVars: { autoplay: 1, controls: 0, disablekb: 1, playsinline: 1, rel: 0 },
        events: {
          onReady: () => {
            const p = playerRef.current;
            if (!p) return;
            try {
              p.unMute();
              p.playVideo();
            } catch {
              /* bloccato dal browser */
            }
          },
          onStateChange: (event) => {
            if (event.data === 1) {
              startedRef.current = true;
              setMusicState("playing");
            }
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
      setMusicReady(true);
      // Tentativo di avvio automatico: i browser possono bloccarlo, in quel
      // caso resta attivo l'avvio al primo gesto dell'utente.
      const autoPlayer = playerRef.current;
      if (autoPlayer) {
        try {
          autoPlayer.unMute();
          autoPlayer.playVideo();
        } catch {
          /* bloccato dal browser: avvio al primo gesto */
        }
      }
      if (pendingStartRef.current) {
        pendingStartRef.current = false;
        const p = playerRef.current;
        if (p) {
          startedRef.current = true;
          p.unMute();
          p.playVideo();
          setMusicState("playing");
        }
      }
    });
    return () => {
      alive = false;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const id = trackAt(category, trackIndex);
    fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://youtu.be/${id}`)}&format=json`,
    )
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

  const toggleMusic = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (musicState === "muted") {
      startedRef.current = true;
      player.unMute();
      setMusicState("playing");
      return;
    }
    if (musicState === "idle") {
      startedRef.current = true;
      player.unMute();
      player.playVideo();
      setMusicState("playing");
      return;
    }
    player.mute();
    setMusicState("muted");
  }, [musicState]);

  const changeTrack = useCallback(
    (direction: number) => {
      const total = tracksOf(category).length;
      const next = (trackIndex + direction + total) % total;
      trackRef.current = next;
      setTrackIndex(next);
      const player = playerRef.current;
      if (!player) return;
      if (musicState === "idle") player.cueVideoById(trackAt(category, next));
      else player.loadVideoById(trackAt(category, next));
    },
    [category, trackIndex, musicState],
  );

  const switchCategory = useCallback(() => {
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
  }, [category, musicState]);

  const enterWith = useCallback(
    ({ category: nextCategory, index: nextIndex }: { category: MusicCategory; index: number }) => {
      enteredRef.current = true;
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
    },
    [],
  );

  // Avvia la musica al primo gesto dell'utente (clic/tocco/tasto): i browser
  // bloccano l'autoplay con audio, quindi serve un'interazione. Così le canzoni
  // si sentono senza che il visitatore debba cercare il pulsante "Musica".
  useEffect(() => {
    const startOnGesture = () => {
      if (startedRef.current) return;
      const player = playerRef.current;
      if (!player) {
        pendingStartRef.current = true;
        return;
      }
      startedRef.current = true;
      try {
        player.unMute();
        player.playVideo();
      } catch {
        /* ignora */
      }
      // Lo stato "playing" viene impostato dall'evento onStateChange (data===1),
      // così il clic sul pulsante "Musica" non viene annullato dal listener globale.
    };
    const events: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "touchstart"];
    events.forEach((eventName) =>
      window.addEventListener(eventName, startOnGesture, { once: false, passive: true }),
    );
    return () => {
      events.forEach((eventName) => window.removeEventListener(eventName, startOnGesture));
    };
  }, []);

  const value = useMemo<MusicContextValue>(
    () => ({
      category,
      trackIndex,
      trackTitle,
      musicReady,
      musicState,
      changeTrack,
      toggleMusic,
      switchCategory,
      enterWith,
    }),
    [
      category,
      trackIndex,
      trackTitle,
      musicReady,
      musicState,
      changeTrack,
      toggleMusic,
      switchCategory,
      enterWith,
    ],
  );

  return (
    <MusicContext.Provider value={value}>
      <div ref={hostRef} className="music-audio" aria-hidden="true" />
      {children}
    </MusicContext.Provider>
  );
}

export function useMusic(): MusicContextValue {
  const value = useContext(MusicContext);
  if (!value) throw new Error("useMusic va usato dentro MusicProvider");
  return value;
}

/** I comandi della musica, identici in ogni pagina. */
export function MusicControls({ showTitle = false }: { showTitle?: boolean }) {
  const {
    category,
    trackIndex,
    trackTitle,
    musicReady,
    musicState,
    changeTrack,
    toggleMusic,
    switchCategory,
  } = useMusic();
  const label = `${category === "oggi" ? "Canzone di oggi" : "Canzone vecchia"} ${trackIndex + 1} di ${tracksOf(category).length}`;

  return (
    <div className="music-group" role="group" aria-label="Canzoni della festa">
      <div className="music-player">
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
      <span className="music-change-hint">cambia canzone</span>
      {showTitle && (
        <span className="music-now" aria-live="polite">
          {trackTitle || label}
        </span>
      )}
    </div>
  );
}
