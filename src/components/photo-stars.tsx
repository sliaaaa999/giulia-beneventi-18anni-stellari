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

/** Each portrait drifts inside its own orbit so faces never cross text or each other. */
export function PhotoStars() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const state = photos.map(() => ({ x: 0, y: 0, angle: Math.random() * Math.PI * 2, target: 0, next: 0 }));
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      state.forEach((s, i) => {
        if (now > s.next) { s.target = Math.random() * Math.PI * 2; s.next = now + 2500 + Math.random() * 3500; }
        s.angle += (s.target - s.angle) * dt;
        s.x += Math.cos(s.angle) * dt * 2;
        s.y += Math.sin(s.angle) * dt * 2;
        if (Math.abs(s.x) > 6) { s.angle = Math.PI - s.angle; s.target = s.angle; s.x = Math.max(-6, Math.min(6, s.x)); }
        if (Math.abs(s.y) > 6) { s.angle = -s.angle; s.target = s.angle; s.y = Math.max(-6, Math.min(6, s.y)); }
        const el = refs.current[i];
        if (el) el.style.transform = `translate(${s.x}px, ${s.y}px)`;
      });
      raf = requestAnimationFrame(step);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (!reduced.matches) { last = performance.now(); raf = requestAnimationFrame(step); }
    };
    start();
    reduced.addEventListener("change", start);
    return () => { cancelAnimationFrame(raf); reduced.removeEventListener("change", start); };
  }, []);
  return (
    <div className="photo-stars" aria-hidden="true">
      {photos.map((src, i) => (
        <div className="photo-orbit" key={src}>
          <div ref={(el) => { refs.current[i] = el; }} className={`photo-star ${i % 2 === 1 || i === 12 ? "photo-circle" : ""}`}>
            <img src={src} alt="" loading="lazy" width={640} height={640} />
          </div>
        </div>
      ))}
    </div>
  );
}
