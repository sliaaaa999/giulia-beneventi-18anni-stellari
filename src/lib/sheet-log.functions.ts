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

/** Crea la scheda se non esiste ancora (l'errore "già esistente" è innocuo). */
const ensured = new Set<string>();
async function ensureTab(title: string): Promise<void> {
  if (ensured.has(title)) return;
  ensured.add(title);
  try {
    await fetch(`${GATEWAY_URL}/spreadsheets/${SHEET_ID}:batchUpdate`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ requests: [{ addSheet: { properties: { title } } }] }),
    });
  } catch {
    ensured.delete(title);
  }
}

async function appendRow(tab: string, row: (string | number)[]): Promise<{ ok: boolean }> {
  try {
    await ensureTab(tab);
    const range = encodeURIComponent(`${tab}!A:F`);
    const res = await fetch(
      `${GATEWAY_URL}/spreadsheets/${SHEET_ID}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      { method: "POST", headers: headers(), body: JSON.stringify({ values: [row] }) },
    );
    if (!res.ok) {
      console.error(`Sheets append ${tab} failed [${res.status}]: ${await res.text()}`);
      return { ok: false };
    }
    return { ok: true };
  } catch (error) {
    console.error("Sheets append error", error);
    return { ok: false };
  }
}

const now = () => new Date().toLocaleString("it-IT", { timeZone: "Europe/Rome" });

/** Il "bot": ogni partita finita viene scritta nella scheda Gioco del foglio. */
export const logGameToSheet = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        nickname: z.string().trim().min(1).max(24),
        score: z.number().int().min(0).max(100000),
        stars: z.number().int().min(0).max(5000),
        duration: z.number().int().min(10).max(180),
      })
      .parse(input),
  )
  .handler(async ({ data }) =>
    appendRow("Gioco", [
      "PARTITA",
      data.nickname,
      data.score,
      data.stars,
      `${data.duration}s`,
      now(),
    ]),
  );

/** Ogni stella aggiunta alla galassia finisce nella scheda Stelle del foglio. */
export const logStarToSheet = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ nickname: z.string().trim().min(1).max(24) }).parse(input))
  .handler(async ({ data }) => appendRow("Stelle", ["STELLA", data.nickname, now()]));
