import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/page-shell";

const ALBUM_URL = "https://jottacloud.com/share/b4fd2kiursd2";

export const Route = createFileRoute("/foto")({
  head: () => ({
    meta: [
      { title: "Le foto della serata | Lost in Giulia's galaxy" },
      {
        name: "description",
        content: "Le foto della serata raccolte dal fotografo: apri l'album e scarica le tue.",
      },
      { name: "theme-color", content: "#090910" },
    ],
  }),
  component: FotoPage,
});

function FotoPage() {
  return (
    <PageShell eyebrow="I RICORDI DELLA SERATA" title="Le foto della serata">
      <section className="album-section" aria-labelledby="album-title">
        <div className="album-card">
          <span className="album-icon" aria-hidden="true">
            <Images size={28} />
          </span>
          <h2 id="album-title">Album foto</h2>
          <p>
            Qui trovi tutte le foto della serata, quelle del fotografo comprese: guardale, scegli le
            tue e scaricale.
          </p>
          <Button asChild className="cosmic-button album-cta">
            <a href={ALBUM_URL} target="_blank" rel="noreferrer">
              Apri l&apos;album <ArrowUpRight size={16} />
            </a>
          </Button>
        </div>
      </section>
    </PageShell>
  );
}
