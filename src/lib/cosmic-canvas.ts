/** Colori condivisi da canvas, grafici e pulsanti (stessa identità del sito). */
export const COSMIC = {
  ink: "#04030a",
  deep: "#0b0618",
  violet: "#a855f7",
  purple: "#7c3aed",
  lilac: "#dcc4ff",
  gold: "#f0c060",
  yellow: "#ffe066",
  aqua: "#5eead4",
  turquoise: "#22d3ee",
  ice: "#bfeefe",
  silver: "#f4f0ff",
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Generatore pseudo-casuale deterministico: la stessa galassia a ogni visita. */
export function seeded(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function drawSpaceBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seed = 7,
  starCount = 140,
): void {
  const sky = ctx.createLinearGradient(0, 0, width, height);
  sky.addColorStop(0, "#05030f");
  sky.addColorStop(0.5, "#090518");
  sky.addColorStop(1, "#04020a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const glow = (x: number, y: number, radius: number, color: string, alpha: number) => {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };

  glow(width * 0.2, height * 0.15, width * 0.42, COSMIC.violet, 0.34);
  glow(width * 0.82, height * 0.72, width * 0.38, COSMIC.purple, 0.28);
  glow(width * 0.66, height * 0.18, width * 0.22, COSMIC.gold, 0.12);

  const random = seeded(seed);
  for (let i = 0; i < starCount; i += 1) {
    const x = random() * width;
    const y = random() * height;
    const r = random() * 1.5 + 0.3;
    ctx.globalAlpha = 0.25 + random() * 0.65;
    ctx.fillStyle = random() > 0.82 ? COSMIC.gold : random() > 0.5 ? COSMIC.lilac : COSMIC.silver;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Stella a quattro punte con alone luminoso. */
export function drawGlowStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  glow = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = color;
  ctx.shadowBlur = radius * 2.6 * glow;
  ctx.fillStyle = color;
  ctx.beginPath();
  const r = radius;
  const inner = radius * 0.22;
  ctx.moveTo(0, -r);
  ctx.lineTo(inner, -inner);
  ctx.lineTo(r, 0);
  ctx.lineTo(inner, inner);
  ctx.lineTo(0, r);
  ctx.lineTo(-inner, inner);
  ctx.lineTo(-r, 0);
  ctx.lineTo(-inner, -inner);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.8, radius * 0.18), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
