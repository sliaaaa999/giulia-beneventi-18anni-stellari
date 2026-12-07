import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Heart, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendPensiero } from "@/lib/pensieri.functions";

type Props = { onSent?: () => void };

export function PensieriForm({ onSent }: Props) {
  const [nome, setNome] = useState("");
  const [testo, setTesto] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const send = useServerFn(sendPensiero);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!nome.trim() || !testo.trim()) {
      setMessage("Scrivi il tuo nome e il pensiero.");
      return;
    }
    setSending(true);
    setMessage("");
    try {
      const result = await send({ data: { nome: nome.trim(), pensierino: testo.trim() } });
      if (!result.ok) {
        setMessage("Non sono riuscita a salvarlo, riprova tra poco.");
        return;
      }
      setSent(true);
      setNome("");
      setTesto("");
      onSent?.();
    } catch {
      setMessage("Non sono riuscita a salvarlo, riprova tra poco.");
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="pensieri-done" role="status">
        <Heart size={22} aria-hidden="true" />
        <p>L&apos;ho letto, grazie ✦</p>
        <button type="button" className="pensieri-again" onClick={() => setSent(false)}>
          Scrivi un altro pensiero
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rsvp-form pensieri-form" aria-label="Pensieri e ricordi">
      <label htmlFor="pensiero-nome">Il tuo nome</label>
      <input
        id="pensiero-nome"
        type="text"
        autoComplete="given-name"
        value={nome}
        maxLength={60}
        onChange={(event) => setNome(event.target.value)}
        required
      />
      <label htmlFor="pensiero-testo">Pensiero o ricordo</label>
      <textarea
        id="pensiero-testo"
        placeholder="Un desiderio, un ricordo, un po' di magia…"
        value={testo}
        maxLength={500}
        onChange={(event) => setTesto(event.target.value)}
        required
      />
      <Button type="submit" disabled={sending} className="cosmic-button submit-button">
        {sending ? "Invio…" : "Mandalo"} <Sparkles size={16} />
      </Button>
      <p id="pensiero-message" role="status">
        {message}
      </p>
    </form>
  );
}
