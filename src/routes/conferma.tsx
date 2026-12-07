import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowUpRight, BadgeCheck, Heart, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CosmicStarfield } from "@/components/cosmic-starfield";
import { CosmicEffects } from "@/components/cosmic-effects";
import { useServerFn } from "@tanstack/react-start";
import { sendRsvp } from "@/lib/rsvp.functions";
import cieloStellato from "@/assets/cielo-stellato.jpg";

export const Route = createFileRoute("/conferma")({
  head: () => ({
    meta: [
      { title: "Conferma la presenza | I miei 18 anni" },
      {
        name: "description",
        content:
          "Segnala celiachia e intolleranze e lascia un pensierino per la festa dei 18 anni. La conferma ufficiale è sul sito di EUFORIA Show Club.",
      },
      { name: "theme-color", content: "#090910" },
    ],
  }),
  component: Conferma,
});

function Conferma() {
  const [attending, setAttending] = useState<"si" | "no">("si");
  const [form, setForm] = useState({ nome: "", cognome: "", telefono: "", email: "", intolleranze: "", pensierino: "" });
  const [celiaco, setCeliaco] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const send = useServerFn(sendRsvp);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.nome.trim() || !form.cognome.trim()) return setMessage("Inserisci nome e cognome.");
    if (form.telefono.replace(/\D/g, "").length < 6) return setMessage("Inserisci un numero di telefono valido.");
    setSending(true);
    setMessage("");
    try {
      const r = await send({ data: { ...form, celiaco, presenza: attending } });
      if (!r.ok) {
        setMessage("Non sono riuscita a salvare la risposta, riprova tra poco.");
        return;
      }
      setSent(true);
      setForm({ nome: "", cognome: "", telefono: "", email: "", intolleranze: "", pensierino: "" });
      setCeliaco(false);
      setAttending("si");
    } catch {
      setMessage("Non sono riuscita a salvare la risposta sul foglio. Riprova tra poco.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-root rsvp-page">
      <div className="birth-sky" aria-hidden="true"><img src={cieloStellato} alt="" width={1392} height={752} /></div>
      <CosmicStarfield />
      <CosmicEffects />
      <main className="invite-container">
        <nav className="invite-nav" aria-label="Navigazione conferma">
          <Link className="mini-brand" to="/"><Sparkles size={17} /> 03/01/2009</Link>
          <div className="nav-links">
            <Link to="/" className="nav-back"><ArrowLeft size={15} /> Torna all&apos;invito</Link>
          </div>
        </nav>

        <section className="rsvp-section rsvp-standalone" aria-labelledby="conferma-title">
          <p className="section-eyebrow">INTANTO, RACCONTAMI <span>✦</span></p>
          <div className="section-heading"><span>✦</span><h2 id="conferma-title">E tu ci sarai?</h2><span>✦</span></div>
          <p className="description">
            La conferma ufficiale della presenza si fa sulla pagina di EUFORIA Show Club. Qui puoi intanto dirmi se ci
            sarai, segnalarmi celiachia o intolleranze e lasciarmi un pensierino: mi serve per la cena e per il cuore.
          </p>
          <p className="rsvp-event-line">Sabato 2 gennaio 2027 · dalle 20:00 · EUFORIA Show Club, Roma</p>

          <a className="rsvp-official-link" href="https://euforiashowclub.com/giulia-benvenuti/" target="_blank" rel="noreferrer">
            Conferma la presenza sul sito ufficiale <ArrowUpRight size={15} />
          </a>

          <div className="rsvp-serious">
            <BadgeCheck size={18} aria-hidden="true" />
            <span>Quello che scrivi qui viene registrato in privato: telefono, email e intolleranze non sono mai visibili sul sito.</span>
          </div>

          {sent ? (
            <div className="rsvp-success" role="status">
              <BadgeCheck size={30} aria-hidden="true" />
              <h3>Presenza registrata</h3>
              <p>Grazie di cuore: la tua conferma è arrivata e la troverò nel foglio della festa.</p>
              <Button asChild className="cosmic-button rsvp-cta-button">
                <Link to="/">Torna all&apos;invito <Sparkles size={16} /></Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="rsvp-form" aria-label="Conferma presenza">
              <div className="two-cols">
                <div><label htmlFor="nome">Nome *</label><input id="nome" type="text" autoComplete="given-name" value={form.nome} maxLength={60} onChange={set("nome")} required /></div>
                <div><label htmlFor="cognome">Cognome *</label><input id="cognome" type="text" autoComplete="family-name" value={form.cognome} maxLength={60} onChange={set("cognome")} required /></div>
              </div>
              <label htmlFor="telefono">Telefono *</label>
              <input id="telefono" type="tel" autoComplete="tel" value={form.telefono} maxLength={25} onChange={set("telefono")} required />
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" value={form.email} maxLength={120} onChange={set("email")} />
              <fieldset><legend>Presenza</legend>
                <div className="radio-group">
                  <label className={attending === "si" ? "selected" : ""}><input type="radio" name="attending" checked={attending === "si"} onChange={() => setAttending("si")} /> Ci sarò <Sparkles size={15} /></label>
                  <label className={attending === "no" ? "selected" : ""}><input type="radio" name="attending" checked={attending === "no"} onChange={() => setAttending("no")} /> Non potrò esserci</label>
                </div>
              </fieldset>
              <label className="check-row"><input type="checkbox" checked={celiaco} onChange={(e) => setCeliaco(e.target.checked)} /> Sono celiaco/a</label>
              <label htmlFor="intolleranze">Altre intolleranze</label>
              <input id="intolleranze" type="text" value={form.intolleranze} maxLength={300} onChange={set("intolleranze")} />
              <label htmlFor="pensierino">Un pensierino per me</label>
              <textarea id="pensierino" placeholder="Un desiderio, un ricordo, un po’ di magia…" value={form.pensierino} maxLength={500} onChange={set("pensierino")} />
              <Button type="submit" disabled={sending} className="cosmic-button submit-button">{sending ? "Invio…" : "Conferma la presenza"} <Heart size={17} /></Button>
              <p id="message" role="status">{message}</p>
              <p className="rsvp-privacy">I tuoi dati vengono salvati in modo privato nel foglio della festa: telefono, email e intolleranze non sono mai visibili sul sito.</p>
            </form>
          )}
        </section>

        <footer>
          <span className="footer-sparkle">✦</span>
          <p>SEI UN PIANETA SPECIALE</p>
          <small>03/01/2009 · 02.01.2027</small>
          <span className="footer-signoff">con amore, dal mio universo al tuo ♡</span>
        </footer>
      </main>
    </div>
  );
}
