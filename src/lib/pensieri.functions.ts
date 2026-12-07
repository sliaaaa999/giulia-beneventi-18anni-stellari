import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_sheets/v4";
const SHEET_ID = "1Y3mjHXj3HiI3IaaDxpxz8In-5xX7rV_IkZlf6e5wII0";
/** Scheda del foglio dedicata solo ai pensieri e ai ricordi. */
const TAB = "Pensieri";

function headers() {
  const lovable = process.env["LOVABLE_API_KEY"];
  const sheets = process.env["GOOGLE_SHEETS_API_KEY"];
  if (!lovable || !sheets) throw new Error("Collegamento a Google Fogli mancante");
  return {
    Authorization: `Bearer ${lovable}`,
    "X-Connection-Api-Key": sheets,
    "Content-Type": "application/json",
  };
}

let tabReady = false;
/** Crea la scheda «Pensieri» se non esiste ancora (l'errore «già esistente» è innocuo). */
async function ensureTab(): Promise<void> {
  if (tabReady) return;
  try {
    const res = await fetch(`${GATEWAY_URL}/spreadsheets/${SHEET_ID}:batchUpdate`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ requests: [{ addSheet: { properties: { title: TAB } } }] }),
    });
    if (res.ok) tabReady = true;
  } catch {
    /* riprova al prossimo invio */
  }
}

const pensieroSchema = z.object({
  nome: z.string().trim().min(1).max(60),
  pensierino: z.string().trim().min(1).max(500),
});

export const sendPensiero = createServerFn({ method: "POST" })
  .inputValidator((input) => pensieroSchema.parse(input))
  .handler(async ({ data }) => {
    await ensureTab();
    const row = [
      data.nome,
      data.pensierino,
      new Date().toLocaleString("it-IT", { timeZone: "Europe/Rome" }),
    ];
    const range = encodeURIComponent(`${TAB}!A:C`);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const res = await fetch(
          `${GATEWAY_URL}/spreadsheets/${SHEET_ID}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
          { method: "POST", headers: headers(), body: JSON.stringify({ values: [row] }) },
        );
        if (res.ok) return { ok: true as const };
        console.error(
          `Sheets append ${TAB} failed [${res.status}] tentativo ${attempt + 1}: ${await res.text()}`,
        );
      } catch (error) {
        console.error(`Sheets append ${TAB} error tentativo ${attempt + 1}`, error);
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    return { ok: false as const };
  });

/** Legge la scheda «Pensieri» e, se ci sono, anche i pensierini già salvati nella scheda principale. */
export const listPensieri = createServerFn({ method: "GET" }).handler(async () => {
  const read = async (encodedRange: string): Promise<string[][]> => {
    try {
      const res = await fetch(`${GATEWAY_URL}/spreadsheets/${SHEET_ID}/values/${encodedRange}`, {
        headers: headers(),
      });
      if (!res.ok) return [];
      const json = (await res.json()) as { values?: string[][] };
      return json.values ?? [];
    } catch (error) {
      console.error("Sheets read pensieri error", error);
      return [];
    }
  };

  const [pensieri, rsvp] = await Promise.all([
    read(encodeURIComponent(`${TAB}!A2:C500`)),
    read("A2:I500"),
  ]);

  const items = [
    ...pensieri
      .filter((r) => r[1]?.trim())
      .map((r) => ({ nome: r[0] ?? "", pensierino: r[1] ?? "" })),
    ...rsvp
      .filter((r) => r[0] && r[7]?.trim())
      .map((r) => ({ nome: r[0] ?? "", pensierino: r[7] ?? "" })),
  ];
  return { items };
});
