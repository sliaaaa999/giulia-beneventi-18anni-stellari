import { useEffect, useState } from "react";
import { Sparkles, Volume2 } from "lucide-react";
import cieloStellato from "@/assets/cielo-stellato.jpg";

export type MusicCategory = "oggi" | "vecchie";

type Props = {
  tracks: Record<MusicCategory, readonly string[]>;
  onEnter: (choice: { category: MusicCategory; index: number }) => void;
};

const LABELS: Record<MusicCategory, string> = {
  oggi: "Canzoni di oggi",
  vecchie: "Canzoni vecchie",
};

export function EntryGate({ tracks, onEnter }: Props) {
  const [category, setCategory] = useState<MusicCategory>("oggi");
  const [index, setIndex] = useState(0);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const list = tracks[category];

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const ids = Array.from(new Set([...tracks.oggi, ...tracks.vecchie]));
    Promise.all(
      ids.map(async (id) => {
        try {
          const response = await fetch(
            `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://youtu.be/${id}`)}&format=json`,
          );
          if (!response.ok) return [id, ""] as const;
          const data = (await response.json()) as { title?: string };
          return [id, data.title ?? ""] as const;
        } catch {
          return [id, ""] as const;
        }
      }),
    ).then((entries) => {
      if (alive) setTitles(Object.fromEntries(entries));
    });
    return () => {
      alive = false;
    };
  }, [tracks]);

  const chooseCategory = (next: MusicCategory) => {
    setCategory(next);
    setIndex(0);
  };

  return (
    <div className="entry-gate" role="dialog" aria-modal="true" aria-labelledby="entry-text">
      <img className="entry-gate-sky" src={cieloStellato} alt="" width={1392} height={752} />
      <div className="entry-gate-inner">
        <p className="entry-gate-eyebrow">✦ 03.01.2027 · IL MIO UNIVERSO ✦</p>
        <p className="entry-gate-text" id="entry-text">
          Fin da piccola il mio sogno è diventare una Star: essere unica, diversa dagli altri.
          Questo sito l’ho realizzato interamente da me, pezzo per pezzo: ogni cosa che tocchi
          prende vita, dalle stelle che si accendono a ogni gesto alla musica che trovi in basso.
          Guarda, tocca, ascolta: questo universo è ora aperto a te che fai un po’ parte di me!!!
        </p>

        <div className="entry-songs">
          <p className="entry-label">Scegli la canzone</p>
          <div className="entry-tabs" role="tablist" aria-label="Categorie musicali">
            {(Object.keys(LABELS) as MusicCategory[]).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={category === key}
                className={`entry-tab${category === key ? " is-active" : ""}`}
                onClick={() => chooseCategory(key)}
              >
                {LABELS[key]}
              </button>
            ))}
          </div>
          <div
            className="entry-list"
            role="listbox"
            aria-label={`${LABELS[category]}: scegli il brano`}
          >
            {list.map((id, position) => (
              <button
                key={id}
                type="button"
                role="option"
                aria-selected={index === position}
                className={`entry-track${index === position ? " is-active" : ""}`}
                onClick={() => setIndex(position)}
              >
                <span className="num">{String(position + 1).padStart(2, "0")}</span>
                <span className="t">{titles[id] || `Canzone ${position + 1}`}</span>
              </button>
            ))}
          </div>
        </div>

        <button type="button" className="entry-enter" onClick={() => onEnter({ category, index })}>
          Entra!! <Sparkles size={18} />
        </button>
        <p className="entry-hint">
          <Volume2 size={12} aria-hidden="true" /> Alza un po’ il volume: la musica parte appena
          entri.
        </p>
      </div>
    </div>
  );
}
