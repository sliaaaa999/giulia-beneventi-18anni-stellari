import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { PageShell } from "@/components/page-shell";
import { PensieriForm } from "@/components/pensieri-form";
import { listPensieri } from "@/lib/pensieri.functions";

export const Route = createFileRoute("/ricordi")({
  head: () => ({
    meta: [
      { title: "Pensieri e ricordi | Lost in Giulia's galaxy" },
      {
        name: "description",
        content: "Lascia un pensiero o un ricordo per Giulia e leggi quelli degli altri invitati.",
      },
      { name: "theme-color", content: "#090910" },
    ],
  }),
  component: RicordiPage,
});

function RicordiPage() {
  const [dediche, setDediche] = useState<{ nome: string; pensierino: string }[]>([]);
  const list = useServerFn(listPensieri);

  const load = useCallback(() => {
    list()
      .then((result) => setDediche(result.items.filter((item) => item.pensierino.trim())))
      .catch(() => {});
  }, [list]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <PageShell eyebrow="PAROLE DALLA GALASSIA" title="Pensieri e ricordi">
      <div className="pensieri-card">
        <PensieriForm onSent={load} />
      </div>

      <section className="dedications-section" aria-labelledby="ricordi-title">
        <div className="section-heading">
          <span>✦</span>
          <h2 id="ricordi-title">Le dediche</h2>
          <span>✦</span>
        </div>
        <p className="dedications-intro">I pensieri che mi avete lasciato, raccolti qui.</p>
        {dediche.length === 0 ? (
          <p className="dedications-empty">Ancora nessuna dedica: scrivi la prima ✧</p>
        ) : (
          <ul className="dedications-list">
            {dediche.map((item, index) => (
              <li key={`${item.nome}-${index}`}>
                <p>“{item.pensierino}”</p>
                <span>— {item.nome}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageShell>
  );
}
