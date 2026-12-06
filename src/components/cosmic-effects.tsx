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
  shape: "dot" | "star" | "ring";
};

const COLORS = [COSMIC.violet, COSMIC.gold, COSMIC.yellow, COSMIC.lilac];
const SELECTOR = "a, button, [role='button'], input[type='submit'], label.cosmic-button";

export function CosmicEffects() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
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
      const count = 16;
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
      sparks.push({ x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: 6, color: COSMIC.lilac, shape: "ring" });
      sparks.push({ x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, size: 4, color: COSMIC.gold, shape: "ring" });
      if (!running) {
        running = true;
        raf = requestAnimationFrame(frame);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (reduced.matches) return;
      const target = event.target as HTMLElement | null;
      const trigger = target?.closest<HTMLElement>(SELECTOR);
      if (!trigger || trigger.hasAttribute("disabled")) return;
      launch(event.clientX, event.clientY);
      trigger.classList.remove("fx-pulse");
      void trigger.offsetWidth;
      trigger.classList.add("fx-pulse");
      window.setTimeout(() => trigger.classList.remove("fx-pulse"), 700);
    };

    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={ref} className="fx-layer" aria-hidden="true" />;
}
