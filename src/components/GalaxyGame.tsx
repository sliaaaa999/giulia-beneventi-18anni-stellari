import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronsUp, Gauge, Heart, Play, RotateCcw, Sparkles, Star, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_DURATION,
  addStar,
  checkNickname,
  loadLeaderboard,
  loadSettings,
  nicknameError,
  normalizeNickname,
  submitGame,
  type DataSource,
  type GameSettings,
  type LeaderRow,
  type NicknameCheck,
  type SubmitResult,
} from "@/lib/galaxy";
import { COSMIC, clamp, drawGlowStar, drawSpaceBackground, seeded } from "@/lib/cosmic-canvas";

type Phase = "menu" | "playing" | "result";
type ItemKind = "star" | "superstar" | "asteroid";

type Item = {
  id: number;
  x: number;
  y: number;
  kind: ItemKind;
  radius: number;
  rot: number;
  spin: number;
  fall: number;
  drift: number;
};

type Particle = {
  kind: "spark" | "ring" | "label";
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  text: string;
};

type Input = { left: boolean; right: boolean; accel: boolean; brake: boolean };

const EMPTY_INPUT: Input = { left: false, right: false, accel: false, brake: false };

function newToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("it-IT", { day: "2-digit", month: "short" });
}

export default function GalaxyGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<Input>({ ...EMPTY_INPUT });
  const tokenRef = useRef<string>("");
  const submittedRef = useRef<string | null>(null);

  const [phase, setPhase] = useState<Phase>("menu");
  const [nickname, setNickname] = useState("");
  const [check, setCheck] = useState<NicknameCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [settings, setSettings] = useState<GameSettings>({ duration: DEFAULT_DURATION, effects: "full" });
  const [score, setScore] = useState(0);
  const [collected, setCollected] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_DURATION);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderRow[]>([]);
  const [source, setSource] = useState<DataSource>("cloud");
  const [message, setMessage] = useState("");
  const [starAdded, setStarAdded] = useState(false);

  /* --------------------------------------------------------- dati iniziali -- */

  const refreshLeaderboard = useCallback(() => {
    loadLeaderboard().then(({ rows, source: from }) => {
      setLeaderboard(rows);
      if (from === "local") setSource("local");
    });
  }, []);

  useEffect(() => {
    let alive = true;
    loadSettings().then(({ settings: loaded, source: from }) => {
      if (!alive) return;
      setSettings(loaded);
      setTimeLeft(loaded.duration);
      if (from === "local") setSource("local");
    });
    refreshLeaderboard();
    const refresh = () => refreshLeaderboard();
    window.addEventListener("galassia:cambiata", refresh);
    return () => {
      alive = false;
      window.removeEventListener("galassia:cambiata", refresh);
    };
  }, [refreshLeaderboard]);

  /* ------------------------------------------------------- verifica nickname */

  useEffect(() => {
    const clean = normalizeNickname(nickname);
    if (!clean) {
      setCheck(null);
      setChecking(false);
      return;
    }
    const problem = nicknameError(clean);
    if (problem) {
      setCheck({ valid: false, available: false, nickname: clean, bestScore: 0, message: problem, source });
      setChecking(false);
      return;
    }
    setChecking(true);
    let cancelled = false;
    const timer = window.setTimeout(() => {
      checkNickname(clean).then((value) => {
        if (cancelled) return;
        setCheck(value);
        setChecking(false);
        if (value.source === "local") setSource("local");
      });
    }, 420);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [nickname]);

  /* ------------------------------------------------------------- avvio ----- */

  const startGame = useCallback(() => {
    const clean = normalizeNickname(nickname);
    const problem = nicknameError(clean);
    if (problem) {
      setMessage(problem);
      return;
    }
    setMessage("");
    setNickname(clean);
    setScore(0);
    setCollected(0);
    setLives(3);
    setTimeLeft(settings.duration);
    setResult(null);
    setStarAdded(false);
    setSaving(false);
    inputRef.current = { ...EMPTY_INPUT };
    tokenRef.current = newToken();
    submittedRef.current = null;
    setPhase("playing");
  }, [nickname, settings.duration]);

  const endGame = useCallback((finalScore: number, finalStars: number) => {
    inputRef.current = { ...EMPTY_INPUT };
    setScore(finalScore);
    setCollected(finalStars);
    setPhase("result");
  }, []);

  /* --------------------------------------------------------- ciclo di gioco - */

  useEffect(() => {
    if (phase !== "playing") return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const density = settings.effects === "soft" ? 0.55 : settings.effects === "max" ? 1.7 : 1;
    const duration = clamp(settings.duration, 10, 300);

    let width = 0;
    let height = 0;
    let unit = 1;
    let backdrop: HTMLCanvasElement | null = null;

    const buildBackdrop = () => {
      backdrop = document.createElement("canvas");
      backdrop.width = Math.max(1, Math.round(width));
      backdrop.height = Math.max(1, Math.round(height));
      const bctx = backdrop.getContext("2d");
      if (bctx) drawSpaceBackground(bctx, width, height, 31, 150);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(240, Math.round(rect.width));
      height = Math.max(260, Math.round(rect.height));
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      unit = clamp(Math.min(width, height) / 460, 0.68, 1.4);
      buildBackdrop();
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const items: Item[] = [];
    const particles: Particle[] = [];
    const twinkles = Array.from({ length: 46 }, () => {
      const random = seeded(Math.floor(Math.random() * 100000));
      return { x: random(), y: random(), r: random() * 1.4 + 0.4, phase: random() * Math.PI * 2 };
    });

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let spawnIn = 0.35;
    let playerX = 0.5;
    let velocity = 0;
    let shipTilt = 0;
    let speed = 1;
    let targetSpeed = 1;
    let currentScore = 0;
    let currentStars = 0;
    let shields = 3;
    let shownSecond = duration;
    let shownScore = 0;
    let shownStars = 0;
    let shownShields = 3;
    let shake = 0;
    let flash = 0;
    let ended = false;
    let nextId = 0;

    const burst = (x: number, y: number, color: string, count: number, power = 1) => {
      const total = reduced ? Math.max(2, Math.round(count * 0.3)) : Math.round(count * density);
      for (let i = 0; i < total; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const velocityParticle = (0.6 + Math.random() * 1.8) * power * unit;
        particles.push({
          kind: "spark",
          x,
          y,
          vx: Math.cos(angle) * velocityParticle * 90,
          vy: Math.sin(angle) * velocityParticle * 90,
          life: 0.45 + Math.random() * 0.55,
          max: 1,
          size: (1.2 + Math.random() * 2.4) * unit,
          color,
          text: "",
        });
      }
      particles.push({
        kind: "ring",
        x,
        y,
        vx: 0,
        vy: 0,
        life: 0.5,
        max: 0.5,
        size: 8 * unit,
        color,
        text: "",
      });
    };

    const label = (x: number, y: number, text: string, color: string) => {
      particles.push({
        kind: "label",
        x,
        y,
        vx: 0,
        vy: -46 * unit,
        life: 0.9,
        max: 0.9,
        size: 14 * unit,
        color,
        text,
      });
    };

    const spawn = () => {
      const roll = Math.random();
      const kind: ItemKind = roll < 0.12 ? "superstar" : roll < 0.79 ? "star" : "asteroid";
      items.push({
        id: nextId++,
        x: 0.09 + Math.random() * 0.82,
        y: -0.08,
        kind,
        radius: (kind === "asteroid" ? 17 : kind === "superstar" ? 15 : 12) * unit,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.6,
        fall: kind === "asteroid" ? 0.36 : 0.3,
        drift: (Math.random() - 0.5) * 0.05,
      });
    };

    const shipY = () => height - 56 * unit;
    const shipX = () => playerX * width;

    const drawAsteroid = (item: Item) => {
      const x = item.x * width;
      const y = item.y * height;
      const r = item.radius;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(item.rot);
      ctx.shadowColor = "rgba(168,85,247,.8)";
      ctx.shadowBlur = 18 * unit;
      const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.15, 0, 0, r);
      grad.addColorStop(0, "#7d5aa8");
      grad.addColorStop(0.6, "#41215c");
      grad.addColorStop(1, "#1b0a2b");
      ctx.fillStyle = grad;
      ctx.beginPath();
      const points = 9;
      for (let i = 0; i < points; i += 1) {
        const angle = (i / points) * Math.PI * 2;
        const radius = r * (0.82 + ((i * 37) % 10) / 55);
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(220,196,255,.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "rgba(8,3,16,.55)";
      ctx.beginPath();
      ctx.arc(-r * 0.26, -r * 0.12, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(r * 0.28, r * 0.3, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawCollectible = (item: Item) => {
      const x = item.x * width;
      const y = item.y * height;
      const color = item.kind === "superstar" ? COSMIC.gold : COSMIC.yellow;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(item.rot * 0.35);
      if (item.kind === "superstar") {
        ctx.strokeStyle = "rgba(240,192,96,.65)";
        ctx.lineWidth = 1.5 * unit;
        ctx.beginPath();
        ctx.arc(0, 0, item.radius * 1.7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = "rgba(240,192,96,.35)";
        ctx.beginPath();
        ctx.arc(0, 0, item.radius * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      drawGlowStar(ctx, 0, 0, item.radius, color, item.kind === "superstar" ? 1.5 : 1);
      ctx.restore();
    };

    const drawShip = () => {
      const x = shipX();
      const y = shipY();
      const jitterX = shake > 0 ? (Math.random() - 0.5) * shake * 0.7 : 0;
      const jitterY = shake > 0 ? (Math.random() - 0.5) * shake * 0.7 : 0;
      ctx.save();
      ctx.translate(x + jitterX, y + jitterY + (reduced ? 0 : Math.sin(elapsed * 3) * 1.4));
      ctx.rotate(shipTilt);

      const flame = (16 + Math.sin(elapsed * 28) * 5 + (speed - 1) * 16) * unit;
      const flameGrad = ctx.createLinearGradient(0, 12 * unit, 0, 12 * unit + flame);
      flameGrad.addColorStop(0, "rgba(255,224,102,.95)");
      flameGrad.addColorStop(0.45, "rgba(168,85,247,.72)");
      flameGrad.addColorStop(1, "rgba(168,85,247,0)");
      ctx.fillStyle = flameGrad;
      ctx.beginPath();
      ctx.moveTo(-6 * unit, 12 * unit);
      ctx.quadraticCurveTo(0, 12 * unit + flame, 6 * unit, 12 * unit);
      ctx.closePath();
      ctx.fill();

      ctx.shadowColor = COSMIC.violet;
      ctx.shadowBlur = 22 * unit;
      const body = ctx.createLinearGradient(0, -22 * unit, 0, 14 * unit);
      body.addColorStop(0, "#ffffff");
      body.addColorStop(0.5, "#e9d9ff");
      body.addColorStop(1, "#b98ef0");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(0, -22 * unit);
      ctx.quadraticCurveTo(9 * unit, -4 * unit, 10 * unit, 13 * unit);
      ctx.lineTo(-10 * unit, 13 * unit);
      ctx.quadraticCurveTo(-9 * unit, -4 * unit, 0, -22 * unit);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = "rgba(124,58,237,.85)";
      ctx.beginPath();
      ctx.moveTo(10 * unit, 13 * unit);
      ctx.lineTo(20 * unit, 18 * unit);
      ctx.lineTo(9 * unit, 5 * unit);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-10 * unit, 13 * unit);
      ctx.lineTo(-20 * unit, 18 * unit);
      ctx.lineTo(-9 * unit, 5 * unit);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = COSMIC.yellow;
      ctx.shadowColor = COSMIC.yellow;
      ctx.shadowBlur = 14 * unit;
      ctx.beginPath();
      ctx.arc(0, -6 * unit, 4.2 * unit, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawParticles = () => {
      for (const particle of particles) {
        const progress = 1 - particle.life / particle.max;
        ctx.save();
        if (particle.kind === "ring") {
          ctx.globalAlpha = Math.max(0, particle.life / particle.max) * 0.8;
          ctx.strokeStyle = particle.color;
          ctx.lineWidth = 2 * unit;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size + progress * 70 * unit, 0, Math.PI * 2);
          ctx.stroke();
        } else if (particle.kind === "label") {
          ctx.globalAlpha = Math.max(0, particle.life / particle.max);
          ctx.fillStyle = particle.color;
          ctx.font = `600 ${particle.size}px Jost, system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText(particle.text, particle.x, particle.y);
        } else {
          ctx.globalAlpha = Math.max(0, particle.life / particle.max);
          ctx.fillStyle = particle.color;
          ctx.shadowColor = particle.color;
          ctx.shadowBlur = 10 * unit;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    const frame = (now: number) => {
      if (ended) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      const remaining = Math.max(0, duration - elapsed);
      const seconds = Math.ceil(remaining);
      if (seconds !== shownSecond) {
        shownSecond = seconds;
        setTimeLeft(seconds);
      }
      if (remaining <= 0) {
        ended = true;
        setTimeLeft(0);
        endGame(currentScore, currentStars);
        return;
      }

      const input = inputRef.current;
      targetSpeed = input.accel ? 1.9 : input.brake ? 0.6 : 1;
      speed += (targetSpeed - speed) * Math.min(1, dt * 3.2);

      const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      velocity += (direction * 0.78 - velocity) * Math.min(1, dt * 10);
      playerX = clamp(playerX + velocity * dt, 0.06, 0.94);
      shipTilt = velocity * 0.32;

      spawnIn -= dt;
      if (spawnIn <= 0) {
        spawn();
        spawnIn = (0.44 / speed) * (0.78 + Math.random() * 0.6);
      }

      const px = shipX();
      const py = shipY();
      const hitRadius = 18 * unit;

      for (let i = items.length - 1; i >= 0; i -= 1) {
        const item = items[i];
        if (!item) continue;
        item.y += item.fall * speed * dt;
        item.x = clamp(item.x + item.drift * dt, 0.05, 0.95);
        item.rot += item.spin * dt;

        const ix = item.x * width;
        const iy = item.y * height;
        const distance = Math.hypot(ix - px, iy - py);

        if (distance < item.radius + hitRadius) {
          items.splice(i, 1);
          if (item.kind === "asteroid") {
            shields -= 1;
            currentScore = Math.max(0, currentScore - 5);
            shake = 16 * unit;
            flash = 0.55;
            burst(ix, iy, COSMIC.violet, 26, 1.1);
            label(ix, iy, "−5", "#f0a6ff");
            if (shields <= 0) {
              shields = 0;
              ended = true;
              setLives(0);
              setScore(currentScore);
              setCollected(currentStars);
              endGame(currentScore, currentStars);
              return;
            }
          } else {
            const gain = item.kind === "superstar" ? 25 : 10;
            currentScore += gain;
            currentStars += 1;
            burst(ix, iy, item.kind === "superstar" ? COSMIC.gold : COSMIC.yellow, item.kind === "superstar" ? 30 : 18, 1);
            burst(ix, iy, COSMIC.lilac, 8, 0.7);
            label(ix, iy, `+${gain}`, item.kind === "superstar" ? COSMIC.gold : COSMIC.silver);
          }
          continue;
        }

        if (item.y > 1.08) items.splice(i, 1);
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const particle = particles[i];
        if (!particle) continue;
        particle.life -= dt;
        if (particle.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vx *= 1 - dt * 1.4;
        particle.vy *= 1 - dt * 1.4;
      }

      if (currentScore !== shownScore) {
        shownScore = currentScore;
        setScore(currentScore);
      }
      if (currentStars !== shownStars) {
        shownStars = currentStars;
        setCollected(currentStars);
      }
      if (shields !== shownShields) {
        shownShields = shields;
        setLives(shields);
      }

      if (backdrop) ctx.drawImage(backdrop, 0, 0, width, height);
      else {
        ctx.fillStyle = COSMIC.ink;
        ctx.fillRect(0, 0, width, height);
      }

      for (const star of twinkles) {
        const alpha = reduced ? 0.5 : 0.25 + (Math.sin(elapsed * 2 + star.phase) + 1) * 0.35;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = star.r > 1.2 ? COSMIC.gold : COSMIC.silver;
        ctx.beginPath();
        ctx.arc(star.x * width, star.y * height, star.r * unit, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const item of items) {
        if (item.kind === "asteroid") drawAsteroid(item);
        else drawCollectible(item);
      }

      drawParticles();
      drawShip();

      if (flash > 0) {
        flash = Math.max(0, flash - dt * 1.8);
        ctx.save();
        ctx.globalAlpha = flash * 0.4;
        ctx.fillStyle = "#a855f7";
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
      if (shake > 0) shake = Math.max(0, shake - dt * 46);

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);

    return () => {
      ended = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      inputRef.current = { ...EMPTY_INPUT };
    };
  }, [phase, settings.duration, settings.effects, endGame]);

  /* ------------------------------------------------------- comandi tastiera - */

  useEffect(() => {
    if (phase !== "playing") return;
    const keys = inputRef.current;

    const handleDown = (event: KeyboardEvent) => {
      const key = event.key;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(key)) event.preventDefault();
      if (key === "ArrowLeft" || key === "a" || key === "A") keys.left = true;
      if (key === "ArrowRight" || key === "d" || key === "D") keys.right = true;
      if (key === "ArrowUp" || key === "w" || key === "W") keys.accel = true;
      if (key === "ArrowDown" || key === "s" || key === "S") keys.brake = true;
    };
    const handleUp = (event: KeyboardEvent) => {
      const key = event.key;
      if (key === "ArrowLeft" || key === "a" || key === "A") keys.left = false;
      if (key === "ArrowRight" || key === "d" || key === "D") keys.right = false;
      if (key === "ArrowUp" || key === "w" || key === "W") keys.accel = false;
      if (key === "ArrowDown" || key === "s" || key === "S") keys.brake = false;
    };
    const release = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.accel = false;
      inputRef.current.brake = false;
    };

    window.addEventListener("keydown", handleDown);
    window.addEventListener("keyup", handleUp);
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("keydown", handleDown);
      window.removeEventListener("keyup", handleUp);
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
    };
  }, [phase]);

  /* ------------------------------------------------------ salvataggio partita */

  useEffect(() => {
    if (phase !== "result") return;
    const token = tokenRef.current;
    if (!token || submittedRef.current === token) return;
    submittedRef.current = token;
    let alive = true;
    setSaving(true);
    submitGame({ nickname, score, stars: collected, duration: settings.duration, token })
      .then((value) => {
        if (!alive) return;
        setResult(value);
        setSaving(false);
        if (value.source === "local") setSource("local");
        refreshLeaderboard();
      })
      .catch(() => {
        if (!alive) return;
        setSaving(false);
      });
    return () => {
      alive = false;
    };
  }, [phase, nickname, score, collected, settings.duration, refreshLeaderboard]);

  /* ------------------------------------------------------------- azioni ----- */

  const compactNickname = () => {
    const clean = normalizeNickname(nickname);
    setNickname(clean);
  };

  const addMyStar = async () => {
    const clean = normalizeNickname(nickname);
    if (nicknameError(clean)) return;
    setStarAdded(true);
    const added = await addStar(clean);
    if (added.source === "local") setSource("local");
    window.dispatchEvent(new CustomEvent("galassia:cambiata"));
    refreshLeaderboard();
    document.getElementById("costellazioni")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const scrollToLeaderboard = () => {
    document.getElementById("classifica")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const holdButton = (key: keyof Input) => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      inputRef.current[key] = true;
    },
    onPointerUp: () => {
      inputRef.current[key] = false;
    },
    onPointerCancel: () => {
      inputRef.current[key] = false;
    },
    onLostPointerCapture: () => {
      inputRef.current[key] = false;
    },
    onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
  });

  const activeCheck = check && check.nickname === normalizeNickname(nickname) ? check : null;
  const canStart = !nicknameError(nickname);

  return (
    <section className="game-section" id="gioco" aria-labelledby="game-title">
      <p className="section-eyebrow">
        UNA MISSIONE PER TUTTI <span>✦</span> NESSUN PERDENTE
      </p>
      <div className="section-heading">
        <span>✦</span>
        <h2 id="game-title">Missione: salva la galassia</h2>
        <span>✦</span>
      </div>
      <p className="game-intro">
        La galassia ha bisogno di te! Entra nella missione, raccogli le stelle e contribuisci a salvare il nostro
        universo.
      </p>

      <div className={`game-shell game-${phase}`}>
        {phase === "menu" && (
          <div className="game-screen game-menu">
            <div className="game-deco" aria-hidden="true">
              <span className="deco-planet deco-planet-one" />
              <span className="deco-planet deco-planet-two" />
              <span className="deco-rock deco-rock-one" />
              <span className="deco-rock deco-rock-two" />
              <span className="deco-rock deco-rock-three" />
              <span className="deco-ship">🚀</span>
            </div>
            <div className="game-menu-copy">
              <p className="game-badge">ARCADE · {settings.duration} SECONDI · 3 VITE</p>
              <h3>MISSIONE: SALVA LA GALASSIA</h3>
              <p className="game-menu-lead">Scegli il tuo nome e lascia il tuo segno nella galassia.</p>

              <label htmlFor="galaxy-nickname">Il tuo nickname</label>
              <input
                id="galaxy-nickname"
                type="text"
                inputMode="text"
                autoComplete="nickname"
                maxLength={24}
                value={nickname}
                onChange={(event) => {
                  setMessage("");
                  setNickname(normalizeNickname(event.target.value));
                }}
                onBlur={compactNickname}
                placeholder="es. Stella di Giulia"
              />
              <p
                className={`nick-status ${
                  checking ? "is-checking" : activeCheck?.valid === false ? "is-bad" : "is-good"
                }`}
                role="status"
              >
                {checking
                  ? "Verifico il nickname…"
                  : (activeCheck?.message ?? "Da 2 a 24 caratteri: lettere, numeri, spazi, . _ - '")}
              </p>
              {message && <p className="game-error">{message}</p>}

              <Button onClick={startGame} disabled={!canStart} className="cosmic-button game-start">
                INIZIA LA MISSIONE <Play size={16} />
              </Button>

              <ul className="game-rules">
                <li>
                  <Star size={14} /> Raccogli le stelle: 10 punti, le stelle d’oro 25.
                </li>
                <li>
                  <Gauge size={14} /> Evita gli asteroidi: −5 punti e una vita.
                </li>
                <li>
                  <Trophy size={14} /> Qui non esistono perdenti: ogni stella è importante.
                </li>
              </ul>
            </div>
          </div>
        )}

        {phase === "playing" && (
          <div className="game-play">
            <div className="game-hud" aria-live="polite">
              <div className="hud-cell">
                <span className="hud-label">PILOTA</span>
                <strong>{normalizeNickname(nickname)}</strong>
              </div>
              <div className="hud-cell">
                <span className="hud-label">PUNTEGGIO</span>
                <strong>{score}</strong>
              </div>
              <div className="hud-cell">
                <span className="hud-label">STELLE</span>
                <strong>{collected}</strong>
              </div>
              <div className="hud-cell">
                <span className="hud-label">TEMPO</span>
                <strong>{timeLeft}s</strong>
              </div>
              <div className="hud-cell hud-lives">
                <span className="hud-label">VITE</span>
                <strong>
                  {[0, 1, 2].map((index) => (
                    <Heart key={index} size={14} className={index < lives ? "is-on" : "is-off"} />
                  ))}
                </strong>
              </div>
            </div>

            <div className="game-canvas-wrap">
              <canvas
                ref={canvasRef}
                className="game-canvas"
                role="img"
                aria-label="Campo di gioco: la tua astronave raccoglie stelle ed evita gli asteroidi"
              />
            </div>

            <div className="touch-pad" aria-label="Comandi touch">
              <button type="button" className="touch-key" {...holdButton("left")}>
                <ArrowLeft size={22} /> SINISTRA
              </button>
              <button type="button" className="touch-key touch-key-accel" {...holdButton("accel")}>
                <ChevronsUp size={22} /> ACCELERA
              </button>
              <button type="button" className="touch-key" {...holdButton("right")}>
                DESTRA <ArrowRight size={22} />
              </button>
            </div>
            <p className="game-hint">Computer: ← → per muoverti, ↑ accelera, ↓ rallenta. Smartphone: tieni premuti i pulsanti.</p>
          </div>
        )}

        {phase === "result" && (
          <div className="game-screen game-result">
            <p className="game-badge">MISSIONE {saving ? "IN CORSO" : "COMPLETATA"}</p>
            <h3>MISSIONE COMPLETATA!</h3>
            <p className="game-result-lead">Hai contribuito a salvare la galassia!</p>

            <div className="result-grid">
              <div>
                <span>NICKNAME</span>
                <strong>{normalizeNickname(nickname)}</strong>
              </div>
              <div>
                <span>PUNTEGGIO</span>
                <strong>{score}</strong>
              </div>
              <div>
                <span>STELLE RACCOLTE</span>
                <strong>{collected}</strong>
              </div>
              <div>
                <span>MISSIONI COMPLETATE</span>
                <strong>{saving ? "…" : (result?.missions ?? 0)}</strong>
              </div>
            </div>

            {result?.newRecord && <p className="result-record">✦ Nuovo record personale: {result.bestScore} ✦</p>}
            {result && !result.ok && (
              <p className="game-error">
                {result.source === "local"
                  ? "Partita salvata su questo dispositivo: la classifica condivisa si attiverà appena Lovable Cloud applica le tabelle del gioco."
                  : "La partita non è stata registrata nella classifica condivisa. Riprova tra qualche secondo."}
              </p>
            )}

            <p className="winner-banner">
              QUI NON ESISTONO PERDENTI. OGNI STELLA È IMPORTANTE. OGNI PERSONA È UN VINCITORE.
            </p>
            <p className="game-prize">Il drink della serata è per tutti i partecipanti: non dipende dal punteggio.</p>

            <div className="result-actions">
              <Button onClick={startGame} className="cosmic-button">
                RIGIOCA <RotateCcw size={16} />
              </Button>
              <Button onClick={scrollToLeaderboard} variant="outline" className="game-ghost">
                VEDI LA CLASSIFICA <Trophy size={16} />
              </Button>
              <Button onClick={addMyStar} variant="outline" className="game-ghost" disabled={starAdded}>
                {starAdded ? "STELLA AGGIUNTA ✦" : "AGGIUNGI LA MIA STELLA"} <Sparkles size={16} />
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="leaderboard" id="classifica">
        <div className="leaderboard-head">
          <h3>CLASSIFICA DELLA GALASSIA</h3>
          <p>Puramente informativa e divertente: nessun vincitore unico, ogni partecipante resta nella galassia.</p>
        </div>

        {leaderboard.length === 0 ? (
          <div className="lb-empty">
            <Star size={22} />
            <p>La classifica aspetta la prima stella: gioca la tua missione.</p>
          </div>
        ) : (
          <ol className="lb-list">
            {leaderboard.map((row, index) => (
              <li className="lb-row" key={row.id}>
                <span className="lb-pos">{index + 1}</span>
                <span className="lb-name">
                  {row.nickname}
                  {index === 0 && <Star size={13} className="lb-crown" />}
                </span>
                <span className="lb-score">{row.best_score}</span>
                <span className="lb-meta">
                  {row.missions_completed} missioni · {formatDate(row.last_played_at)}
                </span>
              </li>
            ))}
          </ol>
        )}

        {source === "local" && (
          <p className="data-note">
            Questa classifica è salvata su questo dispositivo. Appena Lovable Cloud applica le tabelle del gioco,
            gli stessi dati si sincronizzano tra tutti i telefoni.
          </p>
        )}
      </div>
    </section>
  );
}
