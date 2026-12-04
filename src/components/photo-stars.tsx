import { useEffect, useRef } from "react";
import f1 from "@/assets/foto-1.jpeg.asset.json";
import f2 from "@/assets/foto-2.jpeg.asset.json";
import f3 from "@/assets/foto-3.jpeg.asset.json";
import f4 from "@/assets/foto-4.jpeg.asset.json";
import f5 from "@/assets/foto-5.jpeg.asset.json";
import f6 from "@/assets/foto-6.jpeg.asset.json";
import f7 from "@/assets/foto-7.jpeg.asset.json";
import f8 from "@/assets/foto-8.jpeg.asset.json";
import f9 from "@/assets/foto-9.jpeg.asset.json";

const photos = [f1, f2, f3, f4, f5, f6, f7, f8, f9].map((p) => p.url);

/** Star-shaped photos drifting behind the page, turning to new directions now and then. */
export function PhotoStars() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const state = photos.map(() => {
      const a = Math.random() * Math.PI * 2;
      return { x: Math.random(), y: Math.random(), a, target: a, speed: 0.012 + Math.random() * 0.012, spin: Math.random() * 360, next: 0 };
    });
    let raf = 0; let last = performance.now();
    const place = () => state.forEach((s, i) => {
      const el = refs.current[i];
      if (el) el.style.transform = `translate(${s.x * (innerWidth - el.offsetWidth)}px, ${s.y * (innerHeight - el.offsetHeight)}px) rotate(${s.spin}deg)`;
    });
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      for (const s of state) {
        if (now > s.next) { s.target = s.a + (Math.random() - 0.5) * Math.PI * 1.4; s.next = now + 2500 + Math.random() * 4000; }
        s.a += (s.target - s.a) * Math.min(1, dt * 0.8);
        s.x += Math.cos(s.a) * s.speed * dt; s.y += Math.sin(s.a) * s.speed * dt;
        if (s.x < 0 || s.x > 1) { s.a = Math.PI - s.a; s.target = s.a; s.x = Math.max(0, Math.min(1, s.x)); }
        if (s.y < 0 || s.y > 1) { s.a = -s.a; s.target = s.a; s.y = Math.max(0, Math.min(1, s.y)); }
        s.spin += dt * 6;
      }
      place(); raf = requestAnimationFrame(step);
    };
    const start = () => { cancelAnimationFrame(raf); place(); if (!reduced.matches) { last = performance.now(); raf = requestAnimationFrame(step); } };
    start();
    addEventListener("resize", place); reduced.addEventListener("change", start);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", place); reduced.removeEventListener("change", start); };
  }, []);
  return (
    <div className="photo-stars" aria-hidden="true">
      {photos.map((src, i) => (
        <div key={src} ref={(el) => { refs.current[i] = el; }} className="photo-star"><img src={src} alt="" loading="lazy" /></div>
      ))}
    </div>
  );
}
