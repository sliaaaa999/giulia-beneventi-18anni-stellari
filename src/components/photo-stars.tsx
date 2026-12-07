import { useEffect, useRef } from "react";

/** Tutti i ritratti in `src/assets`: le nuove foto vengono incluse da sole. */
const modules = import.meta.glob<string>("@/assets/ritratto-*.jpg", {
  eager: true,
  query: "?url",
  import: "default",
});
const photos = [
  ...new Set(
    Object.keys(modules)
      .sort()
      .map((key) => modules[key])
      .filter(Boolean),
  ),
];

type Orbit = {
  /** Centro dell'orbita in percentuale rispetto al viewport. */
  x: number;
  y: number;
  /** Profondità: più alta = più vicina, quindi più grande. */
  depth: number;
};

/** I ritratti orbitano solo lungo i bordi, lontano dal centro del testo. */
const ORBITS: Orbit[] = [
  { x: 6, y: 9, depth: 0.92 },
  { x: 13.5, y: 25, depth: 1.04 },
  { x: 5.8, y: 41, depth: 0.96 },
  { x: 14, y: 57, depth: 1.08 },
  { x: 6, y: 73, depth: 0.9 },
  { x: 13, y: 89, depth: 1.02 },
  { x: 94, y: 7.5, depth: 1.02 },
  { x: 86.5, y: 23, depth: 0.94 },
  { x: 94.2, y: 39, depth: 1.07 },
  { x: 86, y: 55, depth: 0.98 },
  { x: 93.8, y: 71, depth: 0.9 },
  { x: 87, y: 87, depth: 1.03 },
  { x: 30, y: 6.5, depth: 0.85 },
  { x: 70, y: 7, depth: 0.88 },
  { x: 32, y: 93.5, depth: 0.86 },
  { x: 68, y: 93, depth: 0.9 },
];

/** Oltre le 16 posizioni curate, distribuiamo le foto su un'ellisse. */
function orbitFor(index: number): Orbit {
  const known = ORBITS[index];
  if (known) return known;
  const angle = (index / Math.max(photos.length, 1)) * Math.PI * 2 - Math.PI / 2;
  return {
    x: 50 + Math.cos(angle) * 43,
    y: 50 + Math.sin(angle) * 45,
    depth: 0.9 + (index % 4) * 0.06,
  };
}

/**
 * Le fotografie vivono esclusivamente sullo sfondo, ognuna dentro una cornice
 * a stella con la sua palette spaziale (i colori sono in `styles.css`). Ogni
 * stella percorre un'ellissi lenta: si avvicina, si allontana e incrocia le
 * vicine. La cella resta sotto ai contenuti e il volto è sempre integro al
 * centro, mai tagliato.
 */
export function PhotoStars() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const motions = photos.map((_, index) => ({
      phase: (index / photos.length) * Math.PI * 2 + index * 0.43,
      speed: 0.15 + (index % 6) * 0.022 + index * 0.004,
    }));

    const resize = () => {
      viewport.width = window.innerWidth;
      viewport.height = window.innerHeight;
    };
    window.addEventListener("resize", resize);

    let raf = 0;

    const step = (now: number) => {
      const t = now / 1000;
      const ampX = Math.max(20, Math.min(82, viewport.width * 0.048));
      const ampY = Math.max(24, Math.min(92, viewport.height * 0.072));
      photos.forEach((_, index) => {
        const element = refs.current[index];
        const motion = motions[index];
        if (!element || !motion) return;
        const orbit = orbitFor(index);
        const x = Math.sin(t * motion.speed + motion.phase) * ampX;
        const y = Math.cos(t * motion.speed * 0.83 + motion.phase * 1.37) * ampY;
        const scale = orbit.depth * (1 + (y / ampY) * 0.1);
        const rotate = (x / ampX) * 4;
        element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rotate.toFixed(2)}deg)`;
      });
      raf = requestAnimationFrame(step);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduced.matches || document.hidden) {
        refs.current.forEach((element, index) => {
          if (element) element.style.transform = `scale(${orbitFor(index).depth})`;
        });
        return;
      }
      raf = requestAnimationFrame(step);
    };

    start();
    reduced.addEventListener("change", start);
    document.addEventListener("visibilitychange", start);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      reduced.removeEventListener("change", start);
      document.removeEventListener("visibilitychange", start);
    };
  }, []);

  return (
    <div className="photo-galaxy" aria-hidden="true">
      {photos.map((src, index) => {
        const orbit = orbitFor(index);
        return (
          <div
            className="photo-cell"
            key={src}
            style={{
              left: `${orbit.x}%`,
              top: `${orbit.y}%`,
              zIndex: 10 + Math.round(orbit.depth * 10),
            }}
          >
            <div
              ref={(element) => {
                refs.current[index] = element;
              }}
              className="photo-card"
            >
              <span className="photo-halo" />
              <span className="photo-star-frame" />
              <img
                className="photo-portrait"
                src={src}
                alt=""
                loading="lazy"
                decoding="async"
                width={640}
                height={640}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
