import { useEffect, useRef } from "react";

type Star = {
  x: number;
  y: number;
  r: number;
  phase: number;
  vx: number;
  vy: number;
  color: string;
  sparkle: boolean;
};

export function CosmicStarfield() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const palette = ["--primary", "--lilac", "--accent", "--silver", "--aqua", "--ice"];
    let colors: string[] = [];
    let stars: Star[] = [];
    let raf = 0;
    let width = 0;
    let height = 0;
    let last = 0;
    const create = () => {
      width = innerWidth;
      height = innerHeight;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const theme = getComputedStyle(document.documentElement);
      colors = palette.map((token) => theme.getPropertyValue(token).trim());
      stars = Array.from(
        { length: Math.min(850, Math.max(210, Math.floor((width * height) / 1500))) },
        () => {
          const r = Math.random() * 1.2 + 0.35;
          const depth = (r - 0.35) / 1.2;
          return {
            x: Math.random() * width,
            y: Math.random() * height,
            r,
            phase: Math.random() * Math.PI * 2,
            // Le stelle più vicine (e più grandi) scorrono più veloci: parallasse.
            vx: (Math.random() - 0.5) * (12 + depth * 30),
            vy: -(9 + depth * 34),
            color:
              colors[Math.floor(Math.random() * colors.length)] ??
              theme.getPropertyValue("--lilac").trim(),
            sparkle: Math.random() < 0.045,
          };
        },
      );
      last = performance.now();
    };
    const drift = (time: number) => {
      const dt = Math.min(48, Math.max(0, time - last)) / 1000;
      last = time;
      for (const star of stars) {
        star.x += star.vx * dt;
        star.y += star.vy * dt;
        if (star.y < -10) {
          star.y = height + 10;
          star.x = Math.random() * width;
        }
        if (star.x < -10) star.x = width + 10;
        else if (star.x > width + 10) star.x = -10;
      }
    };
    const draw = (time: number) => {
      if (!reduced.matches) drift(time);
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        ctx.globalAlpha = reduced.matches
          ? 0.7
          : 0.38 + (Math.sin(time / 1800 + star.phase) + 1) * 0.29;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        if (star.sparkle) {
          const r = star.r * 4;
          ctx.moveTo(star.x, star.y - r);
          ctx.lineTo(star.x + r * 0.22, star.y - r * 0.22);
          ctx.lineTo(star.x + r, star.y);
          ctx.lineTo(star.x + r * 0.22, star.y + r * 0.22);
          ctx.lineTo(star.x, star.y + r);
          ctx.lineTo(star.x - r * 0.22, star.y + r * 0.22);
          ctx.lineTo(star.x - r, star.y);
          ctx.lineTo(star.x - r * 0.22, star.y - r * 0.22);
          ctx.closePath();
        } else ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduced.matches) raf = requestAnimationFrame(draw);
    };
    const resize = () => {
      create();
      if (reduced.matches) draw(0);
      else {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(draw);
      }
    };
    const motion = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      draw(last);
    };
    create();
    draw(0);
    addEventListener("resize", resize);
    reduced.addEventListener("change", motion);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      reduced.removeEventListener("change", motion);
    };
  }, []);
  return (
    <div className="cosmic-sky" aria-hidden="true">
      <canvas ref={ref} />
      <i className="shooting-star" />
      <i className="shooting-star shooting-star-second" />
    </div>
  );
}
