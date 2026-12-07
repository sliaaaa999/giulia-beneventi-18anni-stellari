import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_sheets/v4";
const SHEET_ID = "1Y3mjHXj3HiI3IaaDxpxz8In-5xX7rV_IkZlf6e5wII0";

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

const rsvpSchema = z.object({
  nome: z.string().trim().min(1).max(60),
  cognome: z.string().trim().min(1).max(60),
  telefono: z.string().trim().min(5).max(25),
  email: z.string().trim().max(120).email().or(z.literal("")),
  celiaco: z.boolean(),
  intolleranze: z.string().trim().max(300),
  presenza: z.enum(["si", "no"]),
  pensierino: z.string().trim().max(500),
});

export const sendRsvp = createServerFn({ method: "POST" })
  .inputValidator((d) => rsvpSchema.parse(d))
  .handler(async ({ data }) => {
    const row = [
      data.nome,
      data.cognome,
      data.telefono,
      data.email,
      data.celiaco ? "SÌ" : "NO",
      data.intolleranze,
      data.presenza === "si" ? "CI SARÒ" : "NON CI SARÒ",
      data.pensierino,
      new Date().toLocaleString("it-IT", { timeZone: "Europe/Rome" }),
    ];
    const normalizeName = (value: string | undefined) =>
      (value ?? "").normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
    const normalizePhone = (value: string | undefined) => (value ?? "").replace(/\D+/g, "");
    const alreadySaved = async (): Promise<boolean> => {
      try {
        const res = await fetch(`${GATEWAY_URL}/spreadsheets/${SHEET_ID}/values/A2:C500`, {
          headers: headers(),
        });
        if (!res.ok) {
          console.error(`Sheets duplicate check failed [${res.status}]: ${await res.text()}`);
          return false;
        }
        const json = (await res.json()) as { values?: string[][] };
        const name = normalizeName(data.nome);
        const surname = normalizeName(data.cognome);
        const phone = normalizePhone(data.telefono);
        return (json.values ?? []).some(
          (r) =>
            normalizeName(r[0]) === name &&
            normalizeName(r[1]) === surname &&
            normalizePhone(r[2]) === phone,
        );
      } catch (error) {
        console.error("Sheets duplicate check error", error);
        return false;
      }
    };
    for (let attempt = 0; attempt < 3; attempt += 1) {
      // Ricontrolla prima di ogni tentativo: se l'append precedente è andato a buon fine
      // ma la risposta è andata persa, la riga esiste già e non va duplicata.
      if (await alreadySaved()) return { ok: true as const };
      try {
        const res = await fetch(
          `${GATEWAY_URL}/spreadsheets/${SHEET_ID}/values/A:I:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
          {
            method: "POST",
            headers: headers(),
            body: JSON.stringify({ values: [row] }),
          },
        );
        if (res.ok) return { ok: true as const };
        console.error(
          `Sheets append failed [${res.status}] tentativo ${attempt + 1}: ${await res.text()}`,
        );
      } catch (error) {
        console.error(`Sheets append error tentativo ${attempt + 1}`, error);
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    return { ok: false as const };
  });

// Public board: only first name, attendance and note — never phone, email or health data.
export const listRsvp = createServerFn({ method: "GET" }).handler(async () => {
  const res = await fetch(`${GATEWAY_URL}/spreadsheets/${SHEET_ID}/values/A2:I500`, {
    headers: headers(),
  });
  if (!res.ok) {
    console.error(`Sheets read failed [${res.status}]: ${await res.text()}`);
    return { items: [] as { nome: string; presenza: string; pensierino: string }[] };
  }
  const json = (await res.json()) as { values?: string[][] };
  const items = (json.values ?? [])
    .filter((r) => r[0])
    .map((r) => ({ nome: r[0] ?? "", presenza: r[6] ?? "", pensierino: r[7] ?? "" }));
  return { items: items.reverse() };
});
