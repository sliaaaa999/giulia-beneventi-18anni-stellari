import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Loader2, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadConstellation, type StarRow } from "@/lib/galaxy";
import { COSMIC, clamp, drawGlowStar, drawSpaceBackground, hashString } from "@/lib/cosmic-canvas";
import { downloadCanvas } from "@/lib/export-png";

type Point = { x: number; y: number; color: string };

function starPositions(stars: StarRow[]): Point[] {
  return stars.map((star, index) => {
    const hash = hashString(`${star.id}:${star.nickname}`);
    const angle = ((index * 137.508 + (hash % 360)) * Math.PI) / 180;
    const band = [0.17, 0.29, 0.41][index % 3] ?? 0.29;
    const jitter = (((hash >>> 7) % 100) / 100) * 0.045;
    const radius = band + jitter;
    return {
      x: clamp(0.5 + Math.cos(angle) * radius, 0.07, 0.93),
      y: clamp(0.5 + Math.sin(angle) * radius * 0.68, 0.11, 0.89),
      color: index % 3 === 0 ? COSMIC.gold : index % 3 === 1 ? COSMIC.lilac : COSMIC.yellow,
    };
  });
}

type PaintOptions = { time: number; motion: boolean; exporting: boolean };

function paint(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  stars: StarRow[],
  options: PaintOptions,
): void {
  const points = starPositions(stars);
  const unit = Math.min(width, height) / 620;

  drawSpaceBackground(ctx, width, height, 21, Math.round(120 * Math.max(1, unit)));

  // Nebulosa centrale: il cuore della galassia.
  const core = ctx.createRadialGradient(width * 0.5, height * 0.5, 0, width * 0.5, height * 0.5, width * 0.34);
  core.addColorStop(0, "rgba(168,85,247,.22)");
  core.addColorStop(0.6, "rgba(124,58,237,.09)");
  core.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, width, height);

  const linkThreshold = 0.42;
  for (let i = 0; i < points.length; i += 1) {
    const from = points[i];
    if (!from) continue;
    for (const step of [1, 3]) {
      const to = points[i + step];
      if (!to) continue;
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      if (distance > linkThreshold) continue;
      const gradient = ctx.createLinearGradient(from.x * width, from.y * height, to.x * width, to.y * height);
      gradient.addColorStop(0, "rgba(220,196,255,.55)");
      gradient.addColorStop(0.5, "rgba(240,192,96,.34)");
      gradient.addColorStop(1, "rgba(168,85,247,.45)");
      ctx.strokeStyle = gradient;
      ctx.lineWidth = Math.max(0.6, 1.1 * unit);
      ctx.shadowColor = COSMIC.lilac;
      ctx.shadowBlur = 8 * unit;
      ctx.beginPath();
      ctx.moveTo(from.x * width, from.y * height);
      ctx.lineTo(to.x * width, to.y * height);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
  }

  const labelSize = clamp(15 - stars.length * 0.11, 8.5, 15) * unit;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  points.forEach((point, index) => {
    const star = stars[index];
    if (!star) return;
    const x = point.x * width;
    const y = point.y * height;
    const pulse = options.motion ? 0.82 + Math.sin(options.time / 900 + index) * 0.18 : 1;
    const radius = clamp(7 - stars.length * 0.02, 3.4, 7) * unit * pulse;

    const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 6.5);
    halo.addColorStop(0, point.color);
    halo.addColorStop(0.25, "rgba(220,196,255,.32)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, radius * 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    drawGlowStar(ctx, x, y, radius, point.color, 1.2);

    const textY = y + radius * 2.7 + labelSize * 0.6;
    ctx.font = `600 ${labelSize}px Jost, system-ui, sans-serif`;
    ctx.fillStyle = "rgba(4,3,10,.65)";
    const textWidth = ctx.measureText(star.nickname).width;
    ctx.beginPath();
    ctx.roundRect
      ? ctx.roundRect(x - textWidth / 2 - 5 * unit, textY - labelSize * 0.72, textWidth + 10 * unit, labelSize * 1.44, 4 * unit)
      : ctx.rect(x - textWidth / 2 - 5 * unit, textY - labelSize * 0.72, textWidth + 10 * unit, labelSize * 1.44);
    ctx.fill();
    ctx.fillStyle = COSMIC.silver;
    ctx.fillText(star.nickname, x, textY);
  });

  if (options.exporting) {
    ctx.textAlign = "center";
    ctx.fillStyle = COSMIC.lilac;
    ctx.font = `500 ${34 * unit}px "Cormorant Garamond", Georgia, serif`;
    ctx.fillText("LA NOSTRA GALASSIA, LE NOSTRE COSTELLAZIONI", width / 2, 62 * unit);
    ctx.fillStyle = "rgba(244,240,255,.7)";
    ctx.font = `400 ${13 * unit}px Jost, system-ui, sans-serif`;
    ctx.fillText(
      `${stars.length} ${stars.length === 1 ? "stella" : "stelle"} · 02.01.2027 · ogni persona è una stella`,
      width / 2,
      height - 34 * unit,
    );
    ctx.fillStyle = COSMIC.gold;
    ctx.font = `500 ${12 * unit}px Jost, system-ui, sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText("BY Yng_9sliax.kiy", width - 26 * unit, height - 58 * unit);
  }
}

export function Constellations() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<StarRow[]>([]);
  const [stars, setStars] = useState<StarRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () => {
      loadConstellation().then(({ stars: rows, source }) => {
        if (!alive) return;
        setStars(rows);
        setLoading(false);
        if (source === "local") setLocalOnly(true);
      });
    };
    load();
    const refresh = () => load();
    window.addEventListener("galassia:cambiata", refresh);
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 25000);
    return () => {
      alive = false;
      window.removeEventListener("galassia:cambiata", refresh);
      window.removeEventListener("focus", refresh);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let raf = 0;
    let start = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(260, Math.round(rect.width));
      height = Math.max(180, Math.round(rect.height));
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();

    const observer = new ResizeObserver(() => {
      resize();
      paint(ctx, width, height, starsRef.current, { time: performance.now(), motion: !reduced, exporting: false });
    });
    observer.observe(canvas);

    const frame = (now: number) => {
      paint(ctx, width, height, starsRef.current, { time: now - start, motion: !reduced, exporting: false });
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    paint(ctx, width, height, starsRef.current, { time: 0, motion: !reduced, exporting: false });
    if (!reduced) raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      start = 0;
    };
  }, []);

  // Ridisegna appena arrivano le stelle (e quando il movimento è ridotto).
  useEffect(() => {
    starsRef.current = stars;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    paint(ctx, rect.width, rect.height, stars, { time: 2000, motion: !reduced, exporting: false });
  }, [stars]);

  const saveGalaxy = useCallback(async () => {
    const rows = starsRef.current;
    if (rows.length === 0) return;
    setSaving(true);
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const exportWidth = 2048;
      const exportHeight = 1152;
      const canvas = document.createElement("canvas");
      canvas.width = exportWidth;
      canvas.height = exportHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas non disponibile");
      paint(ctx, exportWidth, exportHeight, rows, { time: 4000, motion: false, exporting: true });
      await downloadCanvas(canvas, "la-nostra-galassia");
    } finally {
      setSaving(false);
    }
  }, []);

  return (
    <section className="constellation-section" id="costellazioni" aria-labelledby="constellation-title">
      <p className="section-eyebrow">
        L’ULTIMA GRANDE ESPERIENZA <span>✦</span> LA NOSTRA GALASSIA
      </p>
      <div className="section-heading">
        <span>✦</span>
        <h2 id="constellation-title">La nostra galassia, le nostre costellazioni</h2>
        <span>✦</span>
      </div>
      <p className="constellation-subtitle">
        Ogni persona è una stella. Ogni ricordo è una luce. Insieme formiamo una galassia che non smette mai di
        crescere.
      </p>

      <div className="constellation-card">
        <canvas
          ref={canvasRef}
          className="constellation-canvas"
          role="img"
          aria-label={`Costellazione con ${stars.length} stelle e i nickname dei partecipanti`}
        />

        {loading ? (
          <div className="constellation-overlay">
            <Loader2 className="spin" size={26} />
            <p>Sto accendendo le stelle…</p>
          </div>
        ) : (
          stars.length === 0 && (
            <div className="constellation-overlay">
              <Sparkles size={26} />
              <p>La galassia è ancora buia: completa una missione per accendere la prima stella.</p>
            </div>
          )
        )}

        <span className="constellation-count">
          <Star size={14} /> {stars.length} {stars.length === 1 ? "stella" : "stelle"}
        </span>
      </div>

      <div className="constellation-actions">
        <Button onClick={saveGalaxy} disabled={saving || stars.length === 0} className="cosmic-button">
          {saving ? "Creo l’immagine…" : "SALVA LA NOSTRA GALASSIA"} <Download size={16} />
        </Button>
        <p>
          L’immagine PNG conserva sfondo spaziale, stelle, collegamenti, nickname e colori: puoi scaricarla e
          condividerla anche da smartphone.
        </p>
      </div>

      {localOnly && (
        <p className="data-note">
          Le stelle di questa visita sono salvate su questo dispositivo. Con Lovable Cloud collegato, ogni nuova
          stella appare su tutti i telefoni.
        </p>
      )}
    </section>
  );
}
