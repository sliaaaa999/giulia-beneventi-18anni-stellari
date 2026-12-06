import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Download, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COSMIC, drawGlowStar, drawSpaceBackground, roundedRect } from "@/lib/cosmic-canvas";
import { downloadCanvas, loadImage } from "@/lib/export-png";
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

const portraits = [p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12, p13, p14, p15, p16].map((item) => item.url);

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  focus = 0.34,
): void {
  const scale = Math.max(width / image.width, height / image.height);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.width - sourceWidth) / 2;
  const sourceY = Math.max(0, (image.height - sourceHeight) * focus);
  ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
}

export function MemoryWall() {
  const [selected, setSelected] = useState<number>(0);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const cache = useRef(new Map<string, HTMLImageElement>());

  useEffect(() => {
    let alive = true;
    portraits.forEach((src) => {
      loadImage(src)
        .then((image) => {
          if (alive) cache.current.set(src, image);
        })
        .catch(() => undefined);
    });
    return () => {
      alive = false;
    };
  }, []);

  const saveMemory = useCallback(async () => {
    const src = portraits[selected];
    if (!src) return;
    setSaving(true);
    setError("");
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const image = cache.current.get(src) ?? (await loadImage(src));
      cache.current.set(src, image);

      const width = 1080;
      const height = 1350;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas non disponibile");

      drawSpaceBackground(ctx, width, height, 5, 260);

      // Alone dorato e viola dietro il ritratto.
      const halo = ctx.createRadialGradient(width / 2, 620, 60, width / 2, 620, 470);
      halo.addColorStop(0, "rgba(240,192,96,.34)");
      halo.addColorStop(0.45, "rgba(168,85,247,.26)");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      ctx.textAlign = "center";
      ctx.fillStyle = COSMIC.lilac;
      ctx.font = "500 30px Jost, system-ui, sans-serif";
      ctx.fillText("I PROTAGONISTI DELLA MIA GALASSIA", width / 2, 108);
      ctx.fillStyle = COSMIC.silver;
      ctx.font = '500 62px "Cormorant Garamond", Georgia, serif';
      ctx.fillText("18 anni stellari", width / 2, 178);

      // Ritratto ritagliato al centro del volto.
      const radius = 336;
      const centerX = width / 2;
      const centerY = 620;
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      drawCover(ctx, image, centerX - radius, centerY - radius, radius * 2, radius * 2, 0.3);
      ctx.restore();

      const ring = ctx.createLinearGradient(centerX - radius, centerY - radius, centerX + radius, centerY + radius);
      ring.addColorStop(0, COSMIC.gold);
      ring.addColorStop(0.5, COSMIC.lilac);
      ring.addColorStop(1, COSMIC.violet);
      ctx.strokeStyle = ring;
      ctx.lineWidth = 6;
      ctx.shadowColor = COSMIC.violet;
      ctx.shadowBlur = 38;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius + 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      drawGlowStar(ctx, centerX - radius * 0.82, centerY - radius * 0.82, 22, COSMIC.gold, 1.6);
      drawGlowStar(ctx, centerX + radius * 0.86, centerY - radius * 0.5, 15, COSMIC.yellow, 1.4);
      drawGlowStar(ctx, centerX + radius * 0.7, centerY + radius * 0.78, 12, COSMIC.lilac, 1.3);

      const label = name.trim() || "Una stella della mia galassia";
      ctx.fillStyle = COSMIC.silver;
      ctx.font = '500 54px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(label, width / 2, 1084);

      ctx.fillStyle = "rgba(220,196,255,.85)";
      ctx.font = "400 26px Jost, system-ui, sans-serif";
      ctx.fillText("02.01.2027 · EUFORIA SHOW CLUB · ROMA", width / 2, 1132);

      roundedRect(ctx, width / 2 - 250, 1178, 500, 54, 27);
      ctx.fillStyle = "rgba(168,85,247,.18)";
      ctx.fill();
      ctx.strokeStyle = "rgba(220,196,255,.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = COSMIC.lilac;
      ctx.font = "500 20px Jost, system-ui, sans-serif";
      ctx.fillText("OGNI PERSONA È UNA STELLA · OGNI STELLA È IMPORTANTE", width / 2, 1212);

      ctx.textAlign = "right";
      ctx.fillStyle = COSMIC.gold;
      ctx.font = "500 22px Jost, system-ui, sans-serif";
      ctx.fillText("BY Yng_9sliax.kiy", width - 48, height - 46);

      await downloadCanvas(canvas, `ricordo-${label}`);
    } catch (cause) {
      console.error(cause);
      setError("Non sono riuscita a creare l’immagine. Riprova tra un istante.");
    } finally {
      setSaving(false);
    }
  }, [name, selected]);

  return (
    <section className="memory-section" id="protagonisti" aria-labelledby="memory-title">
      <p className="section-eyebrow">
        LE FOTOGRAFIE DELLA SERATA <span>✦</span> I VOLTI DELLA MIA GALASSIA
      </p>
      <div className="section-heading">
        <span>✦</span>
        <h2 id="memory-title">I protagonisti della mia galassia</h2>
        <span>✦</span>
      </div>
      <p className="memory-lead">
        Scegli il tuo ritratto, aggiungi il tuo nome e porta a casa un ricordo stellare della serata.
      </p>

      <div className="memory-layout">
        <figure className="memory-preview">
          <span className="memory-glow" aria-hidden="true" />
          <img src={portraits[selected]} alt="Ritratto selezionato per il ricordo" loading="lazy" />
          <figcaption>
            <Camera size={15} /> {selected + 1} / {portraits.length}
          </figcaption>
        </figure>

        <div className="memory-controls">
          <div className="memory-grid" role="group" aria-label="Scegli una fotografia">
            {portraits.map((src, index) => (
              <button
                key={src}
                type="button"
                className={`memory-thumb ${index === selected ? "is-selected" : ""}`}
                onClick={() => setSelected(index)}
                aria-pressed={index === selected}
                aria-label={`Fotografia ${index + 1}`}
              >
                <img src={src} alt="" loading="lazy" />
              </button>
            ))}
          </div>

          <label htmlFor="memory-name">Il tuo nome (facoltativo)</label>
          <input
            id="memory-name"
            type="text"
            maxLength={40}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Come vuoi apparire nel ricordo?"
          />

          <Button onClick={saveMemory} disabled={saving} className="cosmic-button">
            {saving ? "Creo il ricordo…" : "SALVA IL RICORDO"} <Download size={16} />
          </Button>
          <p className="memory-hint">
            <Sparkles size={14} /> Immagine PNG ad alta risoluzione con tema galassia, pronta da condividere.
          </p>
          {error && <p className="game-error">{error}</p>}
        </div>
      </div>
    </section>
  );
}
