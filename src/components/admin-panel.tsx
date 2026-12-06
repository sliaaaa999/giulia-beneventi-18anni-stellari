import { useCallback, useEffect, useState } from "react";
import { Lock, LogOut, RefreshCw, Save, Settings, ShieldCheck, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  deletePlayer,
  loadConstellation,
  loadGames,
  loadLeaderboard,
  loadSettings,
  saveSettings,
  verifyAdmin,
  type DataSource,
  type EffectLevel,
  type GameRow,
  type GameSettings,
  type LeaderRow,
  type StarRow,
} from "@/lib/galaxy";

type Tab = "classifica" | "partite" | "stelle" | "impostazioni";

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export function AdminPanel() {
  const [open, setOpen] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<Tab>("classifica");
  const [players, setPlayers] = useState<LeaderRow[]>([]);
  const [games, setGames] = useState<GameRow[]>([]);
  const [stars, setStars] = useState<StarRow[]>([]);
  const [settings, setSettings] = useState<GameSettings>({ duration: 30, effects: "full" });
  const [source, setSource] = useState<DataSource>("cloud");
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    const [board, history, constellation, config] = await Promise.all([
      loadLeaderboard(),
      loadGames(80),
      loadConstellation(),
      loadSettings(),
    ]);
    setPlayers(board.rows);
    setGames(history.rows);
    setStars(constellation.stars);
    setSettings(config.settings);
    setSource(
      [board.source, history.source, constellation.source, config.source].includes("local") ? "local" : "cloud",
    );
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    loadAll();
    const refresh = () => loadAll();
    window.addEventListener("galassia:cambiata", refresh);
    return () => window.removeEventListener("galassia:cambiata", refresh);
  }, [unlocked, loadAll]);

  const unlock = async () => {
    setChecking(true);
    setError("");
    const result = await verifyAdmin(passcode);
    setChecking(false);
    if (!result.ok) {
      setError("Passcode non valido.");
      return;
    }
    setUnlocked(true);
  };

  const persist = async () => {
    setBusy(true);
    setNotice("");
    setError("");
    const result = await saveSettings(passcode, settings);
    setBusy(false);
    if (result.ok) {
      setNotice("Configurazione salvata.");
      window.dispatchEvent(new CustomEvent("galassia:cambiata"));
    } else {
      setError(
        result.error === "non_autorizzato"
          ? "Sessione scaduta: reinserisci il passcode."
          : "Non sono riuscita a salvare la configurazione.",
      );
      if (result.error === "non_autorizzato") setUnlocked(false);
    }
  };

  const removePlayer = async (player: LeaderRow) => {
    if (!window.confirm(`Rimuovere ${player.nickname} dalla galassia? Partite e stella verranno eliminate.`)) return;
    const result = await deletePlayer(passcode, player.id);
    if (!result.ok) {
      setError("Non sono riuscita a rimuovere il partecipante.");
      return;
    }
    setNotice(`${player.nickname} rimosso dalla galassia.`);
    window.dispatchEvent(new CustomEvent("galassia:cambiata"));
    loadAll();
  };

  return (
    <section className="admin-section" id="admin" aria-labelledby="admin-title">
      <h2 id="admin-title" className="sr-only">
        Area riservata
      </h2>

      {!open && (
        <button type="button" className="admin-toggle" onClick={() => setOpen(true)}>
          <Lock size={13} /> Area riservata
        </button>
      )}

      {open && !unlocked && (
        <div className="admin-card admin-lock">
          <div className="admin-head">
            <ShieldCheck size={18} />
            <h3>Area riservata</h3>
            <button type="button" className="admin-close" onClick={() => setOpen(false)}>
              chiudi
            </button>
          </div>
          <p>Accesso solo per l’amministratore: inserisci il passcode della festa.</p>
          <div className="admin-lock-row">
            <input
              type="password"
              value={passcode}
              autoComplete="current-password"
              onChange={(event) => setPasscode(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") unlock();
              }}
              placeholder="Passcode"
              aria-label="Passcode amministratore"
            />
            <Button onClick={unlock} disabled={checking || passcode.length < 4} className="cosmic-button">
              {checking ? "Verifico…" : "ENTRA"}
            </Button>
          </div>
          {error && <p className="game-error">{error}</p>}
        </div>
      )}

      {open && unlocked && (
        <div className="admin-card">
          <div className="admin-head">
            <ShieldCheck size={18} />
            <h3>Area riservata</h3>
            <div className="admin-head-actions">
              <button type="button" className="admin-icon" onClick={() => loadAll()} aria-label="Aggiorna dati">
                <RefreshCw size={15} />
              </button>
              <button
                type="button"
                className="admin-icon"
                onClick={() => {
                  setUnlocked(false);
                  setOpen(false);
                  setPasscode("");
                }}
                aria-label="Esci dall'area riservata"
              >
                <LogOut size={15} />
              </button>
            </div>
          </div>

          <div className="admin-tabs" role="tablist" aria-label="Sezioni amministrazione">
            {(
              [
                ["classifica", "Classifica"],
                ["partite", "Partite"],
                ["stelle", "Costellazioni"],
                ["impostazioni", "Gioco"],
              ] as Array<[Tab, string]>
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                className={tab === value ? "is-active" : ""}
                onClick={() => setTab(value)}
              >
                {label}
              </button>
            ))}
          </div>

          {notice && <p className="admin-notice">{notice}</p>}
          {error && <p className="game-error">{error}</p>}

          {tab === "classifica" && (
            <div className="admin-table" role="table" aria-label="Classifica completa">
              <div className="admin-row admin-row-head" role="row">
                <span>#</span>
                <span>Nickname</span>
                <span>Miglior</span>
                <span>Missioni</span>
                <span />
              </div>
              {players.map((player, index) => (
                <div className="admin-row" role="row" key={player.id}>
                  <span>{index + 1}</span>
                  <span className="admin-name">{player.nickname}</span>
                  <span>{player.best_score}</span>
                  <span>{player.missions_completed}</span>
                  <button
                    type="button"
                    className="admin-icon admin-danger"
                    onClick={() => removePlayer(player)}
                    aria-label={`Rimuovi ${player.nickname}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {players.length === 0 && <p className="admin-empty">Nessun partecipante registrato.</p>}
            </div>
          )}

          {tab === "partite" && (
            <div className="admin-table" role="table" aria-label="Storico delle partite">
              <div className="admin-row admin-row-head admin-row-games" role="row">
                <span>Nickname</span>
                <span>Punti</span>
                <span>Stelle</span>
                <span>Quando</span>
              </div>
              {games.map((game) => (
                <div className="admin-row admin-row-games" role="row" key={game.id}>
                  <span className="admin-name">{game.nickname}</span>
                  <span>{game.score}</span>
                  <span>{game.stars_collected}</span>
                  <span>{formatDateTime(game.created_at)}</span>
                </div>
              ))}
              {games.length === 0 && <p className="admin-empty">Nessuna partita registrata.</p>}
            </div>
          )}

          {tab === "stelle" && (
            <div className="admin-stars">
              <p>
                <Users size={15} /> {stars.length} stelle nella galassia
              </p>
              <div className="admin-star-list">
                {stars.map((star) => (
                  <span key={star.id} className="admin-pill">
                    ✦ {star.nickname}
                  </span>
                ))}
                {stars.length === 0 && <p className="admin-empty">Nessuna stella: la galassia aspetta la prima missione.</p>}
              </div>
            </div>
          )}

          {tab === "impostazioni" && (
            <div className="admin-settings">
              <label htmlFor="admin-duration">Durata della missione (secondi)</label>
              <div className="admin-range">
                <input
                  id="admin-duration"
                  type="range"
                  min={15}
                  max={180}
                  step={5}
                  value={settings.duration}
                  onChange={(event) => setSettings((prev) => ({ ...prev, duration: Number(event.target.value) }))}
                />
                <strong>{settings.duration}s</strong>
              </div>

              <label htmlFor="admin-effects">Intensità degli effetti</label>
              <select
                id="admin-effects"
                value={settings.effects}
                onChange={(event) => setSettings((prev) => ({ ...prev, effects: event.target.value as EffectLevel }))}
              >
                <option value="soft">Delicata</option>
                <option value="full">Completa</option>
                <option value="max">Massima</option>
              </select>

              <Button onClick={persist} disabled={busy} className="cosmic-button">
                {busy ? "Salvo…" : "SALVA CONFIGURAZIONE"} <Save size={16} />
              </Button>
              <p className="admin-hint">
                La durata vale dalla prossima partita. Il premio drink resta per tutti, senza legame con il punteggio.
              </p>
            </div>
          )}

          <p className="admin-hint">
            <Settings size={13} /> {source === "local" ? "Dati locali di questo dispositivo" : "Dati sincronizzati con Lovable Cloud"}
          </p>
        </div>
      )}
    </section>
  );
}
