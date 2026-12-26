"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LADDER, type Locale } from "@/lib/ataxx/ladder";

type Standing = {
  displayName: string;
  beaten: number;
  wins: number;
  games: number;
};

export type ArenaPlayer = { displayName: string };
export type ArenaWins = Record<string, number>;

const COPY = {
  es: {
    join: "ENTRAR A LA TABLA",
    sign: "FIRMAR",
    name: "NOMBRE",
    email: "CORREO",
    consent: "Guarden mis partidas con mi nombre. Pueden entrenar modelos futuros.",
    guest: "Sin firmar, tus partidas se guardan sin nombre y pueden entrenar modelos.",
    submitting: "FIRMANDO…",
    notNow: "Ahora no",
    signOut: "Salir",
    empty: "Todavía no hay nadie.",
    unavailable: "La tabla no responde.",
    retry: "REINTENTAR",
    player: "JUGADOR",
    beaten: "RIVALES",
    wins: "VICTORIAS",
    errors: {
      invalid_name: "El nombre necesita al menos 2 caracteres.",
      invalid_email: "Ese correo no parece válido.",
      consent_required: "Falta aceptar que se guarden con tu nombre.",
      service_unavailable: "El servicio no responde. Intenta de nuevo.",
      unknown: "Algo falló. Intenta de nuevo."
    }
  },
  en: {
    join: "JOIN THE TABLE",
    sign: "SIGN",
    name: "NAME",
    email: "EMAIL",
    consent: "Store my games under my name. They may train future models.",
    guest: "Unsigned, your games are stored without a name and may train models.",
    submitting: "SIGNING…",
    notNow: "Not now",
    signOut: "Sign out",
    empty: "Nobody here yet.",
    unavailable: "The table is not responding.",
    retry: "TRY AGAIN",
    player: "PLAYER",
    beaten: "RIVALS",
    wins: "WINS",
    errors: {
      invalid_name: "The name needs at least 2 characters.",
      invalid_email: "That email does not look valid.",
      consent_required: "You need to agree to storing them under your name.",
      service_unavailable: "The service is not responding. Try again.",
      unknown: "Something failed. Try again."
    }
  }
} as const;

type ArenaStandingsProps = {
  locale: Locale;
  player: ArenaPlayer | null;
  /** False until the session has answered, so nobody is asked to sign twice. */
  ready: boolean;
  /** Changes whenever a stored game could have moved the table. */
  wins: ArenaWins;
  onSignIn: (player: ArenaPlayer, wins: ArenaWins) => void;
  onSignOut: () => void;
};

/** The only place that asks who you are, and only once you ask to sign. */
export function ArenaStandings({
  locale,
  player,
  ready,
  wins,
  onSignIn,
  onSignOut
}: ArenaStandingsProps) {
  const t = COPY[locale];
  const [standings, setStandings] = useState<Standing[] | "failed" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [signing, setSigning] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<keyof typeof t.errors | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/arena/ladder", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (live) setStandings(payload?.standings ?? "failed");
      })
      .catch(() => {
        if (live) setStandings("failed");
      });
    return () => {
      live = false;
    };
  }, [wins, attempt]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;

    const form = new FormData(event.currentTarget);
    setSending(true);
    setError(null);
    try {
      const response = await fetch("/api/arena/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          consent: form.get("consent") === "on",
          arenaCheck: form.get("arena-check"),
          locale
        })
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error in t.errors ? payload.error : "unknown");
        return;
      }
      setSigning(false);
      onSignIn(payload.player, payload.wins ?? {});
    } catch {
      setError("unknown");
    } finally {
      setSending(false);
    }
  };

  if (signing && !player) {
    return (
      <form className="arena-sign" onSubmit={handleSubmit}>
        <label>
          <span>{t.name}</span>
          <input
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={40}
            autoComplete="nickname"
            enterKeyHint="next"
          />
        </label>
        <label>
          <span>{t.email}</span>
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            inputMode="email"
            enterKeyHint="go"
          />
        </label>
        <label className="arena-sign__consent">
          <input name="consent" type="checkbox" required />
          <span>{t.consent}</span>
        </label>
        <input
          className="arena-sign__honeypot"
          name="arena-check"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          readOnly
          data-1p-ignore
          data-bwignore
          data-lpignore="true"
        />
        {error ? <p role="alert">{t.errors[error]}</p> : null}
        <button type="submit" className="arena-button" disabled={sending}>
          {sending ? t.submitting : t.sign}
        </button>
        <button type="button" className="arena-link" onClick={() => setSigning(false)}>
          {t.notNow}
        </button>
      </form>
    );
  }

  return (
    <div className="arena-standings">
      {standings === "failed" ? (
        // Signing goes through the same service, so there is no point offering it.
        <>
          <p role="status">{t.unavailable}</p>
          <button
            type="button"
            className="arena-button"
            onClick={() => {
              setStandings(null);
              setAttempt((current) => current + 1);
            }}
          >
            {t.retry}
          </button>
        </>
      ) : standings?.length === 0 ? (
        <p>{t.empty}</p>
      ) : standings ? (
        <table>
          <thead>
            <tr>
              <th>{t.player}</th>
              <th>{t.beaten}</th>
              <th>{t.wins}</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((row, index) => (
              <tr key={`${row.displayName}-${index}`}>
                <td>{row.displayName}</td>
                <td>
                  {row.beaten}/{LADDER.length}
                </td>
                <td>{row.wins}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {player ? (
        <p className="arena-standings__player">
          <b>{player.displayName}</b>
          <button type="button" className="arena-link" onClick={onSignOut}>
            {t.signOut}
          </button>
        </p>
      ) : ready && standings && standings !== "failed" ? (
        <>
          <button type="button" className="arena-button" onClick={() => setSigning(true)}>
            {t.join}
          </button>
          <small className="arena-standings__guest">{t.guest}</small>
        </>
      ) : null}
    </div>
  );
}
