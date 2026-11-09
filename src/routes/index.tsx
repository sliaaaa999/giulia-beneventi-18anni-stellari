import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "my 18th birthday | A Night Among the Stars" },
      { name: "description", content: "Una notte speciale sotto le stelle. 3 gennaio 2027." },
      { name: "theme-color", content: "#090910" },
      { property: "og:title", content: "my 18th birthday" },
      { property: "og:description", content: "A Night Among the Stars · 3 gennaio 2027" },
      { property: "og:url", content: "/" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Index,
});

type Resp = { name: string; attending: "yes" | "no"; count: number; note: string; date: string };
const STORAGE_KEY = "my18BirthdayResponses";
const EVENT = new Date(2027, 0, 3, 0, 0, 0).getTime();

function getResponses(): Resp[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}

function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let stars: { x: number; y: number; radius: number; alpha: number; speed: number; tint: boolean }[] = [];
    let raf = 0;
    const create = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio;
      canvas.style.width = innerWidth + "px"; canvas.style.height = innerHeight + "px";
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const total = Math.min(600, Math.floor((innerWidth * innerHeight) / 1300));
      stars = Array.from({ length: total }, () => ({
        x: Math.random() * innerWidth, y: Math.random() * innerHeight,
        radius: Math.random() * 1.5 + 0.3, alpha: Math.random(),
        speed: Math.random() * 0.015 + 0.003, tint: Math.random() < 0.12,
      }));
    };
    const animate = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const s of stars) {
        s.alpha += s.speed;
        if (s.alpha > 1 || s.alpha < 0.15) s.speed *= -1;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fillStyle = s.tint ? `rgba(200,180,235,${s.alpha})` : `rgba(255,255,255,${s.alpha})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(animate);
    };
    create(); animate();
    addEventListener("resize", create);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", create); };
  }, []);
  return <canvas id="starfield" ref={ref} />;
}

function Countdown() {
  const [t, setT] = useState<string[] | null>(null);
  useEffect(() => {
    const tick = () => {
      const d = EVENT - Date.now();
      if (d <= 0) return setT(["000", "00", "00", "00"]);
      setT([
        String(Math.floor(d / 86400000)).padStart(3, "0"),
        String(Math.floor((d / 3600000) % 24)).padStart(2, "0"),
        String(Math.floor((d / 60000) % 60)).padStart(2, "0"),
        String(Math.floor((d / 1000) % 60)).padStart(2, "0"),
      ]);
    };
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, []);
  const labels = ["GIORNI", "ORE", "MINUTI", "SECONDI"];
  return (
    <div className="countdown">
      {labels.map((l, i) => (
        <div key={l}><span>{t ? t[i] : "--"}</span><small>{l}</small></div>
      ))}
    </div>
  );
}

function Index() {
  const [responses, setResponses] = useState<Resp[]>([]);
  const [attending, setAttending] = useState<"yes" | "no">("yes");
  const [name, setName] = useState("");
  const [count, setCount] = useState("1");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => { setResponses(getResponses()); }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim().slice(0, 80);
    if (!n) return setMessage("Inserisci il tuo nome.");
    const c = attending === "yes" ? Number(count) : 0;
    if (attending === "yes" && (!Number.isInteger(c) || c < 1 || c > 10))
      return setMessage("Inserisci un numero valido di persone (1–10).");
    const next = [...getResponses(), { name: n, attending, count: c, note: note.trim().slice(0, 500), date: new Date().toLocaleString("it-IT") }];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setResponses(next); setName(""); setCount("1"); setNote(""); setAttending("yes");
      setMessage("Risposta salvata. Grazie di cuore! ✧");
    } catch { setMessage("Impossibile salvare la risposta."); }
  };

  return (
    <div className="space-root">
      <Starfield />
      <main className="invite-container">
        <header>
          <p className="kicker">YOU ARE THE STAR</p>
          <h1>my 18th<br />birthday</h1>
          <p className="subtitle">03 · 01 · 2027</p>
          <div className="star">✦</div>
        </header>

        <section className="card">
          <h2>Countdown</h2>
          <Countdown />
        </section>

        <section className="card event-info">
          <h2>La serata</h2>
          <p><span>Data</span><strong>Domenica 3 gennaio 2027</strong></p>
          <p><span>Dress code</span><strong>TOTAL BLACK</strong></p>
        </section>

        <section className="card">
          <p className="quote">“Stanotte brilliamo insieme,<br />perché ogni stella merita il suo cielo.”</p>
        </section>

        <section className="card">
          <h2>RSVP</h2>
          <p className="description">Fammi sapere se ci sarai ✧</p>
          <form onSubmit={submit}>
            <label htmlFor="name">Nome e cognome</label>
            <input id="name" type="text" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} required />
            <label>Presenza</label>
            <div className="radio-group">
              <label><input type="radio" name="attending" checked={attending === "yes"} onChange={() => setAttending("yes")} /> Ci sarò</label>
              <label><input type="radio" name="attending" checked={attending === "no"} onChange={() => setAttending("no")} /> Non potrò esserci</label>
            </div>
            {attending === "yes" && (
              <>
                <label htmlFor="count">Numero di persone</label>
                <input id="count" type="number" min={1} max={10} value={count} onChange={(e) => setCount(e.target.value)} />
              </>
            )}
            <label htmlFor="note">Un pensierino per me</label>
            <textarea id="note" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
            <button type="submit">INVIA RISPOSTA</button>
            <p id="message">{message}</p>
          </form>
        </section>

        <section className="card">
          <h2>Bacheca delle risposte</h2>
          {responses.length === 0 ? (
            <p className="description" style={{ margin: 0 }}>Nessuna risposta ancora.</p>
          ) : (
            [...responses].reverse().map((r, i) => (
              <div className="guest" key={i}>
                <strong>{r.name}</strong>
                <p>{r.attending === "yes" ? `Presente · ${r.count} ${r.count === 1 ? "persona" : "persone"}` : "Non potrà esserci"}</p>
                {r.note && <p>“{r.note}”</p>}
              </div>
            ))
          )}
        </section>

        <footer>YOU ARE THE STAR<br />✦ 03 · 01 · 2027 ✦</footer>
      </main>
    </div>
  );
}
