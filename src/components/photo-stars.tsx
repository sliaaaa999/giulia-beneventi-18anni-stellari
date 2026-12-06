import { useEffect, useRef } from "react";
import p1 from "@/assets/ritratto-01.jpg.asset.json";
import p2 from "@/assets/ritratto-02.jpg.asset.json";
import p3 from "@/assets/ritratto-03.jpg.asset.json";
import p4 from "@/assets/ritratto-04.jpg.asset.json";
import p5 from "@/assets/ritratto-05.jpg.asset.json";
import p6 from "@/assets/ritratto-06.jpg.asset.json";
import p7 from "@/assets/ritratto-07.jpg.asset.json";
import p8 from "@/assets/ritratto-08.jpg.asset.json";
import p9 from "@/assets/ritratto-09.jpg.asset.json";
import p10 from "@/assets/ritratto-10.jpg.asset.json";
import p11 from "@/assets/ritratto-11.jpg.asset.json";
import p12 from "@/assets/ritratto-12.jpg.asset.json";
import p13 from "@/assets/ritratto-13.jpg.asset.json";
import p14 from "@/assets/ritratto-14.jpg.asset.json";
import p15 from "@/assets/ritratto-15.jpg.asset.json";
import p16 from "@/assets/ritratto-16.jpg.asset.json";

const photos = [p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12, p13, p14, p15, p16].map((photo) => photo.url);

type Motion = { ax: number; ay: number; phase: number; speed: number; depth: number };

/**
 * Ogni ritratto fluttua dentro la propria cella con traiettorie ampie:
 * la cella resta ferma (il volto non finisce mai sul testo) mentre la foto
 * attraversa lo spazio, cambia profondità e incrocia le vicine.
 */
export function PhotoStars() {
  const containerRef = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motions: Motion[] = photos.map((_, index) => ({
      ax: 42,
      ay: 30,
      phase: (index / photos.length) * Math.PI * 2 + Math.random() * 0.7,
      speed: 0.34 + (index % 5) * 0.045 + Math.random() * 0.08,
      depth: 0.94 + (index % 4) * 0.05,
    }));

    const measure = () => {
      const cells = root.querySelectorAll<HTMLElement>(".photo-orbit");
      cells.forEach((cell, index) => {
        const motion = motions[index];
        if (!motion) return;
        const rect = cell.getBoundingClientRect();
        motion.ax = Math.max(16, rect.width * 0.66);
        motion.ay = Math.max(12, rect.height * 0.48);
      });
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(root);

    let raf = 0;
    const step = (now: number) => {
      const t = now / 1000;
      motions.forEach((motion, index) => {
        const element = refs.current[index];
        if (!element) return;
        const x =
          Math.sin(t * motion.speed + motion.phase) * motion.ax +
          Math.sin(t * 0.19 + motion.phase * 1.7) * motion.ax * 0.42;
        const y =
          Math.cos(t * motion.speed * 0.84 + motion.phase * 2.1) * motion.ay +
          Math.cos(t * 0.16 + motion.phase) * motion.ay * 0.36;
        const scale = motion.depth + Math.sin(t * 0.27 + motion.phase) * 0.07;
        const rotate = Math.sin(t * 0.21 + motion.phase) * 2.4;
        element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rotate.toFixed(2)}deg)`;
        element.style.zIndex = String(20 + Math.round(scale * 20));
      });
      raf = requestAnimationFrame(step);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduced.matches) {
        refs.current.forEach((element) => {
          if (element) {
            element.style.transform = "";
            element.style.zIndex = "";
          }
        });
        return;
      }
      raf = requestAnimationFrame(step);
    };

    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else start();
    };

    start();
    reduced.addEventListener("change", start);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      reduced.removeEventListener("change", start);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div className="photo-stars" ref={containerRef} aria-hidden="true">
      {photos.map((src, index) => (
        <div className="photo-orbit" key={src}>
          <div
            ref={(element) => {
              refs.current[index] = element;
            }}
            className={`photo-star ${index % 2 === 1 || index === 12 ? "photo-circle" : ""}`}
          >
            <span className="photo-halo" />
            <span className="photo-trail" />
            <img src={src} alt="" loading="lazy" width={640} height={640} />
          </div>
        </div>
      ))}
    </div>
  );
}
