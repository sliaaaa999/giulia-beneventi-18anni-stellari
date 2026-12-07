import { useEffect, useRef } from "react";
import { COSMIC } from "@/lib/cosmic-canvas";

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
};

const COLORS = [
  COSMIC.violet,
  COSMIC.gold,
  COSMIC.yellow,
  COSMIC.lilac,
  COSMIC.turquoise,
  COSMIC.aqua,
  COSMIC.ice,
  COSMIC.silver,
];

const MAX_SPARKS = 360;

export function CosmicEffects({ className }: { className?: string | undefined } = {}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let raf = 0;
    let running = false;
    const sparks: Spark[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const drawStar = (spark: Spark) => {
      const r = spark.size;
      ctx.beginPath();
      ctx.moveTo(spark.x, spark.y - r);
      ctx.lineTo(spark.x + r * 0.26, spark.y - r * 0.26);
      ctx.lineTo(spark.x + r, spark.y);
      ctx.lineTo(spark.x + r * 0.26, spark.y + r * 0.26);
      ctx.lineTo(spark.x, spark.y + r);
      ctx.lineTo(spark.x - r * 0.26, spark.y + r * 0.26);
      ctx.lineTo(spark.x - r, spark.y);
      ctx.lineTo(spark.x - r * 0.26, spark.y - r * 0.26);
      ctx.closePath();
      ctx.fill();
    };

    const frame = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const spark = sparks[i];
        if (!spark) continue;
        spark.life -= 1 / 60;
        if (spark.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        spark.x += spark.vx;
        spark.y += spark.vy;
        spark.vx *= 0.965;
        spark.vy = spark.vy * 0.965 + 0.12;
        ctx.save();
        ctx.globalAlpha = Math.max(0, spark.life / spark.max);
        ctx.fillStyle = spark.color;
        ctx.shadowColor = spark.color;
        ctx.shadowBlur = 12;
        drawStar(spark);
        ctx.restore();
      }
      if (sparks.length > 0) raf = requestAnimationFrame(frame);
      else running = false;
    };

    const launch = (x: number, y: number) => {
      if (sparks.length > MAX_SPARKS) return;
      const count = coarse ? 13 : 18;
      for (let i = 0; i < count; i += 1) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 1.6 + Math.random() * 3.4;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          life: 0.55 + Math.random() * 0.5,
          max: 1.05,
          size: 1.4 + Math.random() * 2.4,
          color: COLORS[Math.floor(Math.random() * COLORS.length)] ?? COSMIC.violet,
        });
      }
      if (!running) {
        running = true;
        raf = requestAnimationFrame(frame);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (reduced.matches) return;
      // Ogni tocco o clic, anche sullo sfondo, accende solo stelline.
      launch(event.clientX, event.clientY);
    };

    // Anche lo scorrimento lascia una scia di stelline.
    let lastScroll = 0;
    const onScroll = () => {
      if (reduced.matches) return;
      const now = performance.now();
      if (now - lastScroll < 90) return;
      lastScroll = now;
      const count = coarse ? 3 : 5;
      for (let i = 0; i < count; i += 1) {
        const size = 1.2 + Math.random() * 2.2;
        sparks.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8 - 0.4,
          life: 0.6 + Math.random() * 0.7,
          max: 1.3,
          size,
          color: COLORS[Math.floor(Math.random() * COLORS.length)] ?? COSMIC.lilac,
        });
      }
      if (!running) {
        running = true;
        raf = requestAnimationFrame(frame);
      }
    };

    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className={className ? `fx-layer ${className}` : "fx-layer"}
      aria-hidden="true"
    />
  );
}
