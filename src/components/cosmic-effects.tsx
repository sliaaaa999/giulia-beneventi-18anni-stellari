import { useEffect, useRef } from "react";
import { COSMIC } from "@/lib/cosmic-canvas";

type Shape = "dot" | "star" | "ring" | "aura";

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  shape: Shape;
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

const SELECTOR =
  "a, button, [role='button'], [role='tab'], [role='option'], summary, select, input[type='submit'], input[type='button'], label.cosmic-button, .radio-group label, img";

const MAX_SPARKS = 360;

/** Hex a rgba: le sfumature restano trasparenti, senza aloni scuri. */
const fade = (hex: string, alpha: number) => `${hex}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;

export function CosmicEffects() {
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
        const progress = 1 - spark.life / spark.max;
        ctx.save();
        ctx.globalAlpha = Math.max(0, spark.life / spark.max);
        ctx.fillStyle = spark.color;
        ctx.strokeStyle = spark.color;
        ctx.shadowColor = spark.color;
        ctx.shadowBlur = 12;
        if (spark.shape === "ring") {
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(spark.x, spark.y, spark.size + progress * 58, 0, Math.PI * 2);
          ctx.stroke();
        } else if (spark.shape === "aura") {
          const radius = spark.size + progress * 54;
          const nebula = ctx.createRadialGradient(spark.x, spark.y, 0, spark.x, spark.y, radius);
          nebula.addColorStop(0, fade(spark.color, 0.5));
          nebula.addColorStop(0.55, fade(spark.color, 0.16));
          nebula.addColorStop(1, fade(spark.color, 0));
          ctx.shadowBlur = 0;
          ctx.fillStyle = nebula;
          ctx.beginPath();
          ctx.arc(spark.x, spark.y, radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (spark.shape === "star") {
          drawStar(spark);
        } else {
          ctx.beginPath();
          ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
          ctx.fill();
        }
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
          shape: Math.random() > 0.55 ? "star" : "dot",
        });
      }
      sparks.push({ x, y, vx: 0, vy: 0, life: 0.6, max: 0.6, size: 22, color: COSMIC.turquoise, shape: "aura" });
      sparks.push({ x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: 6, color: COSMIC.lilac, shape: "ring" });
      sparks.push({ x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, size: 4, color: COSMIC.gold, shape: "ring" });
      if (!running) {
        running = true;
        raf = requestAnimationFrame(frame);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (reduced.matches) return;
      // Ogni tocco o clic, anche sullo sfondo, accende una stellina.
      launch(event.clientX, event.clientY);
      const target = event.target as HTMLElement | null;
      const trigger = target?.closest<HTMLElement>(SELECTOR);
      if (!trigger || trigger.hasAttribute("disabled") || trigger.tagName === "IMG") return;
      trigger.classList.remove("fx-pulse");
      void trigger.offsetWidth;
      trigger.classList.add("fx-pulse");
      window.setTimeout(() => trigger.classList.remove("fx-pulse"), 700);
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
          shape: Math.random() > 0.6 ? "star" : "dot",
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

  return <canvas ref={ref} className="fx-layer" aria-hidden="true" />;
}
