import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/**
 * Accesso ai dati della galassia.
 *
 * Tutte le scritture passano da funzioni Postgres `security definer`
 * (vedi supabase/migrations): il browser non puo inserire punteggi a mano.
 * Se le funzioni non sono ancora presenti sul database, il sito continua a
 * funzionare salvando i dati su questo dispositivo e lo dichiara all'utente.
 */

const db = supabase as unknown as SupabaseClient;

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 24;
export const DEFAULT_DURATION = 180;
export const ADMIN_PASSCODE_FALLBACK = "Stellare2027";
const LOCAL_KEY = "galassia18:dati:v1";

export type EffectLevel = "soft" | "full" | "max";
export type GameSettings = { duration: number; effects: EffectLevel };
export type DataSource = "cloud" | "local";

export type LeaderRow = {
  id: string;
  nickname: string;
  best_score: number;
  missions_completed: number;
  updated_at: string;
  last_played_at: string | null;
};

export type StarRow = { id: string; nickname: string; created_at: string };

export type GameRow = {
  id: string;
  nickname: string;
  score: number;
  stars_collected: number;
  created_at: string;
};

export type SubmitResult = {
  ok: boolean;
  error: string | null;
  bestScore: number;
  missions: number;
  newRecord: boolean;
  source: DataSource;
};

export type NicknameCheck = {
  valid: boolean;
  available: boolean;
  nickname: string;
  bestScore: number;
  message: string;
  source: DataSource;
};

const NICKNAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ÿĀ-ž0-9 ._'-]+$/;
const LETTER_PATTERN = /[A-Za-zÀ-ÖØ-öø-ÿĀ-ž]/;

export function normalizeNickname(value: string): string {
  return value.replace(/\s+/g, " ").replace(/^\s+/, "").slice(0, NICKNAME_MAX);
}

export function nicknameError(value: string): string | null {
  const v = value.trim();
  if (v.length < NICKNAME_MIN) return "Il nickname deve avere almeno 2 caratteri.";
  if (v.length > NICKNAME_MAX) return "Il nickname può avere al massimo 24 caratteri.";
  if (!NICKNAME_PATTERN.test(v)) return "Sono ammessi solo lettere, numeri, spazi e . _ - '";
  if (!LETTER_PATTERN.test(v)) return "Il nickname deve contenere almeno una lettera.";
  return null;
}

/* ------------------------------------------------------------------ locale -- */

type LocalPlayer = LeaderRow & { created_at: string };
type LocalGame = {
  id: string;
  player_id: string;
  score: number;
  stars_collected: number;
  client_token: string;
  created_at: string;
};
type LocalStar = { id: string; player_id: string; nickname: string; created_at: string };
type LocalState = {
  players: LocalPlayer[];
  games: LocalGame[];
  stars: LocalStar[];
  settings: GameSettings;
};

function blank(): LocalState {
  return {
    players: [],
    games: [],
    stars: [],
    settings: { duration: DEFAULT_DURATION, effects: "full" },
  };
}

function readLocal(): LocalState {
  if (typeof window === "undefined") return blank();
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return blank();
    const parsed = JSON.parse(raw) as Partial<LocalState>;
    return {
      players: Array.isArray(parsed.players) ? parsed.players : [],
      games: Array.isArray(parsed.games) ? parsed.games : [],
      stars: Array.isArray(parsed.stars) ? parsed.stars : [],
      settings: {
        duration: clamp(Number(parsed.settings?.duration ?? DEFAULT_DURATION), 10, 180),
        effects: effectLevel(parsed.settings?.effects),
      },
    };
  } catch {
    return blank();
  }
}

function writeLocal(state: LocalState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent("galassia:cambiata"));
  } catch {
    /* spazio esaurito: i dati restano in memoria per la sessione */
  }
}

function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
    return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function effectLevel(value: unknown): EffectLevel {
  return value === "soft" || value === "max" ? value : "full";
}

function findPlayer(state: LocalState, nickname: string): LocalPlayer | undefined {
  const key = nickname.toLowerCase();
  return state.players.find((p) => p.nickname.toLowerCase() === key);
}

function localLeaderboard(): LeaderRow[] {
  return [...readLocal().players].sort((a, b) => {
    if (b.best_score !== a.best_score) return b.best_score - a.best_score;
    return b.updated_at.localeCompare(a.updated_at);
  });
}

/* ------------------------------------------------------------------ cloud --- */

let cloudBroken = false;

function isSchemaError(error: { code?: string; message?: string }): boolean {
  const code = error.code ?? "";
  if (["PGRST205", "PGRST202", "42P01", "42883", "PGRST204"].includes(code)) return true;
  return /could not find|does not exist|schema cache|function .* not found/i.test(
    error.message ?? "",
  );
}

type CloudResponse<T> = { data: T | null; error: { code?: string; message?: string } | null };

async function cloud<T>(run: () => PromiseLike<CloudResponse<T>>): Promise<{ value: T } | null> {
  if (cloudBroken) return null;
  try {
    const { data, error } = await run();
    if (error) {
      if (isSchemaError(error)) cloudBroken = true;
      console.warn("[galassia]", error.code ?? "", error.message);
      return null;
    }
    return { value: data as T };
  } catch (error) {
    console.warn("[galassia]", error);
    return null;
  }
}

/* ------------------------------------------------------------------- API ---- */

export async function loadSettings(): Promise<{ settings: GameSettings; source: DataSource }> {
  const res = await cloud<{ duration_seconds: number | null; effect_level: string | null }>(() =>
    db.from("galaxy_settings").select("duration_seconds,effect_level").eq("id", 1).maybeSingle(),
  );
  if (res) {
    const row = res.value;
    return {
      settings: {
        duration: clamp(Number(row?.duration_seconds ?? DEFAULT_DURATION), 10, 180),
        effects: effectLevel(row?.effect_level),
      },
      source: "cloud",
    };
  }
  return { settings: readLocal().settings, source: "local" };
}

export async function checkNickname(nickname: string): Promise<NicknameCheck> {
  const clean = normalizeNickname(nickname);
  const problem = nicknameError(clean);
  if (problem) {
    return {
      valid: false,
      available: false,
      nickname: clean,
      bestScore: 0,
      message: problem,
      source: cloudBroken ? "local" : "cloud",
    };
  }

  const res = await cloud<{
    ok: boolean;
    nickname?: string;
    available?: boolean;
    best_score?: number;
    error?: string;
  }>(() => db.rpc("galaxy_check_nickname", { p_nickname: clean }));

  const payload = res?.value;
  if (payload?.ok) {
    const available = payload.available !== false;
    return {
      valid: true,
      available,
      nickname: payload.nickname ?? clean,
      bestScore: payload.best_score ?? 0,
      message: available
        ? "Nickname libero: sarà la tua stella."
        : "Questo nome è già nella galassia: se è il tuo, continua la missione e aggiorna il tuo record.",
      source: "cloud",
    };
  }

  const existing = findPlayer(readLocal(), clean);
  return {
    valid: true,
    available: !existing,
    nickname: clean,
    bestScore: existing?.best_score ?? 0,
    message: existing
      ? "Questo nome è già nella galassia: se è il tuo, continua la missione e aggiorna il tuo record."
      : "Nickname libero: sarà la tua stella.",
    source: "local",
  };
}

export async function loadLeaderboard(): Promise<{ rows: LeaderRow[]; source: DataSource }> {
  const res = await cloud<LeaderRow[]>(() =>
    db
      .from("galaxy_leaderboard")
      .select("id,nickname,best_score,missions_completed,updated_at,last_played_at")
      .order("best_score", { ascending: false })
      .limit(200),
  );
  if (res) return { rows: res.value ?? [], source: "cloud" };
  return { rows: localLeaderboard(), source: "local" };
}

export async function loadConstellation(): Promise<{ stars: StarRow[]; source: DataSource }> {
  const res = await cloud<StarRow[]>(() =>
    db
      .from("galaxy_constellations")
      .select("id,nickname,created_at")
      .order("created_at", { ascending: true })
      .limit(1000),
  );
  if (res) return { stars: res.value ?? [], source: "cloud" };

  const local = readLocal();
  return {
    stars: local.stars.map((s) => ({ id: s.id, nickname: s.nickname, created_at: s.created_at })),
    source: "local",
  };
}

export async function loadGames(limit = 60): Promise<{ rows: GameRow[]; source: DataSource }> {
  const res = await cloud<Array<Record<string, unknown>>>(() =>
    db
      .from("galaxy_games")
      .select("id,score,stars_collected,created_at,galaxy_players(nickname)")
      .order("created_at", { ascending: false })
      .limit(limit),
  );
  if (res) {
    const rows = (res.value ?? []).map((row) => {
      const rel = row["galaxy_players"] as { nickname?: string } | { nickname?: string }[] | null;
      const nickname = Array.isArray(rel) ? (rel[0]?.nickname ?? "—") : (rel?.nickname ?? "—");
      return {
        id: String(row["id"]),
        nickname,
        score: Number(row["score"] ?? 0),
        stars_collected: Number(row["stars_collected"] ?? 0),
        created_at: String(row["created_at"] ?? ""),
      };
    });
    return { rows, source: "cloud" };
  }

  const local = readLocal();
  const rows = [...local.games]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit)
    .map((game) => ({
      id: game.id,
      nickname: local.players.find((p) => p.id === game.player_id)?.nickname ?? "—",
      score: game.score,
      stars_collected: game.stars_collected,
      created_at: game.created_at,
    }));
  return { rows, source: "local" };
}

export type SubmitInput = {
  nickname: string;
  score: number;
  stars: number;
  duration: number;
  token: string;
};

export async function submitGame(input: SubmitInput): Promise<SubmitResult> {
  const clean = normalizeNickname(input.nickname);
  const res = await cloud<{
    ok: boolean;
    error?: string;
    best_score?: number;
    missions_completed?: number;
    new_record?: boolean;
  }>(() =>
    db.rpc("galaxy_submit_game", {
      p_nickname: clean,
      p_score: Math.max(0, Math.round(input.score)),
      p_stars: Math.max(0, Math.round(input.stars)),
      p_duration: clamp(input.duration, 10, 180),
      p_token: input.token,
    }),
  );

  const payload = res?.value;
  if (payload) {
    if (!payload.ok) {
      return {
        ok: false,
        error: payload.error ?? "errore_sconosciuto",
        bestScore: 0,
        missions: 0,
        newRecord: false,
        source: "cloud",
      };
    }
    return {
      ok: true,
      error: null,
      bestScore: payload.best_score ?? 0,
      missions: payload.missions_completed ?? 0,
      newRecord: payload.new_record === true,
      source: "cloud",
    };
  }

  return localSubmit(clean, input);
}

function localSubmit(clean: string, input: SubmitInput): SubmitResult {
  const problem = nicknameError(clean);
  if (problem) {
    return {
      ok: false,
      error: "nickname_non_valido",
      bestScore: 0,
      missions: 0,
      newRecord: false,
      source: "local",
    };
  }
  const state = readLocal();
  const stars = Math.max(0, Math.round(input.stars));
  const score = Math.max(0, Math.round(input.score));
  const duration = clamp(input.duration, 10, 180);
  const maxStars = Math.ceil(duration / 0.3) + 6;
  if (stars > maxStars || score > stars * 25) {
    return {
      ok: false,
      error: "punteggio_non_valido",
      bestScore: 0,
      missions: 0,
      newRecord: false,
      source: "local",
    };
  }
  if (state.games.some((g) => g.client_token === input.token)) {
    const player = findPlayer(state, clean);
    return {
      ok: true,
      error: null,
      bestScore: player?.best_score ?? 0,
      missions: player?.missions_completed ?? 0,
      newRecord: false,
      source: "local",
    };
  }

  const now = new Date().toISOString();
  let player = findPlayer(state, clean);
  if (player) {
    const last = state.games
      .filter((g) => g.player_id === player?.id)
      .reduce<string>((acc, g) => (g.created_at > acc ? g.created_at : acc), "");
    if (last && Date.now() - new Date(last).getTime() < 2000) {
      return {
        ok: false,
        error: "troppo_veloce",
        bestScore: player.best_score,
        missions: player.missions_completed,
        newRecord: false,
        source: "local",
      };
    }
  }
  if (!player) {
    player = {
      id: uid(),
      nickname: clean,
      best_score: 0,
      missions_completed: 0,
      created_at: now,
      updated_at: now,
      last_played_at: null,
    };
    state.players.push(player);
  }

  state.games.push({
    id: uid(),
    player_id: player.id,
    score,
    stars_collected: stars,
    client_token: input.token,
    created_at: now,
  });

  const newRecord = score > player.best_score;
  player.best_score = Math.max(player.best_score, score);
  player.missions_completed += 1;
  player.updated_at = now;
  player.last_played_at = now;

  if (!state.stars.some((s) => s.player_id === player?.id)) {
    state.stars.push({
      id: uid(),
      player_id: player.id,
      nickname: player.nickname,
      created_at: now,
    });
  }

  writeLocal(state);
  return {
    ok: true,
    error: null,
    bestScore: player.best_score,
    missions: player.missions_completed,
    newRecord,
    source: "local",
  };
}

export async function addStar(nickname: string): Promise<{ ok: boolean; source: DataSource }> {
  const clean = normalizeNickname(nickname);
  if (nicknameError(clean)) return { ok: false, source: cloudBroken ? "local" : "cloud" };

  const res = await cloud<{ ok?: boolean }>(() => db.rpc("galaxy_add_star", { p_nickname: clean }));
  if (res) return { ok: res.value?.ok !== false, source: "cloud" };

  const state = readLocal();
  let player = findPlayer(state, clean);
  const now = new Date().toISOString();
  if (!player) {
    player = {
      id: uid(),
      nickname: clean,
      best_score: 0,
      missions_completed: 0,
      created_at: now,
      updated_at: now,
      last_played_at: null,
    };
    state.players.push(player);
  }
  if (!state.stars.some((s) => s.player_id === player?.id)) {
    state.stars.push({
      id: uid(),
      player_id: player.id,
      nickname: player.nickname,
      created_at: now,
    });
    writeLocal(state);
  }
  return { ok: true, source: "local" };
}

export async function verifyAdmin(passcode: string): Promise<{ ok: boolean; source: DataSource }> {
  const res = await cloud<boolean>(() => db.rpc("galaxy_admin_check", { p_passcode: passcode }));
  if (res) return { ok: res.value === true, source: "cloud" };
  return { ok: passcode === ADMIN_PASSCODE_FALLBACK, source: "local" };
}

export async function saveSettings(
  passcode: string,
  settings: GameSettings,
): Promise<{ ok: boolean; error: string | null; source: DataSource }> {
  const res = await cloud<{ ok?: boolean; error?: string }>(() =>
    db.rpc("galaxy_admin_update", {
      p_passcode: passcode,
      p_duration: clamp(settings.duration, 10, 180),
      p_effect: settings.effects,
    }),
  );
  if (res) {
    return { ok: res.value?.ok === true, error: res.value?.error ?? null, source: "cloud" };
  }
  if (passcode !== ADMIN_PASSCODE_FALLBACK) {
    return { ok: false, error: "non_autorizzato", source: "local" };
  }
  const state = readLocal();
  state.settings = { duration: clamp(settings.duration, 10, 180), effects: settings.effects };
  writeLocal(state);
  return { ok: true, error: null, source: "local" };
}

export async function deletePlayer(
  passcode: string,
  playerId: string,
): Promise<{ ok: boolean; source: DataSource }> {
  const res = await cloud<{ ok?: boolean }>(() =>
    db.rpc("galaxy_admin_delete_player", { p_passcode: passcode, p_player_id: playerId }),
  );
  if (res) return { ok: res.value?.ok === true, source: "cloud" };

  if (passcode !== ADMIN_PASSCODE_FALLBACK) return { ok: false, source: "local" };
  const state = readLocal();
  state.players = state.players.filter((p) => p.id !== playerId);
  state.games = state.games.filter((g) => g.player_id !== playerId);
  state.stars = state.stars.filter((s) => s.player_id !== playerId);
  writeLocal(state);
  return { ok: true, source: "local" };
}

export async function isCloudReady(): Promise<boolean> {
  await loadSettings();
  return !cloudBroken;
}
