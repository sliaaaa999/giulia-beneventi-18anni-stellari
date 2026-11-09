import { useEffect, useRef } from "react";

export function CosmicStarfield() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const palette = ["--primary", "--lilac", "--accent", "--silver"];
    let colors: string[] = [];
    let stars: { x: number; y: number; r: number; phase: number; color: string; sparkle: boolean }[] = [];
    let raf = 0;
    let width = 0;
    let height = 0;
    const create = () => {
      width = innerWidth; height = innerHeight;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = width * ratio; canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const theme = getComputedStyle(document.documentElement);
      colors = palette.map((token) => theme.getPropertyValue(token).trim());
      stars = Array.from({ length: Math.min(850, Math.max(210, Math.floor(width * height / 1500))) }, () => ({
        x: Math.random() * width, y: Math.random() * height,
        r: Math.random() * 1.2 + .35, phase: Math.random() * Math.PI * 2,
        color: colors[Math.floor(Math.random() * colors.length)] ?? theme.getPropertyValue("--lilac").trim(), sparkle: Math.random() < .045,
      }));
    };
    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        ctx.globalAlpha = reduced.matches ? .7 : .38 + (Math.sin(time / 1800 + star.phase) + 1) * .29;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        if (star.sparkle) {
          const r = star.r * 4;
          ctx.moveTo(star.x, star.y - r); ctx.lineTo(star.x + r * .22, star.y - r * .22);
          ctx.lineTo(star.x + r, star.y); ctx.lineTo(star.x + r * .22, star.y + r * .22);
          ctx.lineTo(star.x, star.y + r); ctx.lineTo(star.x - r * .22, star.y + r * .22);
          ctx.lineTo(star.x - r, star.y); ctx.lineTo(star.x - r * .22, star.y - r * .22);
          ctx.closePath();
        } else ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduced.matches) raf = requestAnimationFrame(draw);
    };
    const resize = () => { create(); if (reduced.matches) draw(0); };
    const motion = () => { cancelAnimationFrame(raf); draw(0); };
    create(); draw(0);
    addEventListener("resize", resize); reduced.addEventListener("change", motion);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", resize); reduced.removeEventListener("change", motion); };
  }, []);
  return <div className="cosmic-sky" aria-hidden="true"><canvas ref={ref} /><i className="shooting-star" /><i className="shooting-star shooting-star-second" /></div>;
}