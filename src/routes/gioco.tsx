import { createFileRoute } from "@tanstack/react-router";
import GalaxyGame from "@/components/GalaxyGame";
import { PageShell } from "@/components/page-shell";

export const Route = createFileRoute("/gioco")({
  head: () => ({
    meta: [
      { title: "Il gioco delle stelle | Lost in Giulia's galaxy" },
      {
        name: "description",
        content:
          "La sfida delle stelle: raccogli punti, vinci le vite e accendi la tua costellazione.",
      },
      { name: "theme-color", content: "#090910" },
    ],
  }),
  component: GiocoPage,
});

function GiocoPage() {
  return (
    <PageShell eyebrow="LA SFIDA DELLE STELLE" title="Il gioco della galassia">
      <GalaxyGame />
    </PageShell>
  );
}
