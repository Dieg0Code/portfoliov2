/**
 * Games played without an account.
 *
 * Nobody signs in to play, so a finished game has to live somewhere until the
 * player decides whether they want a name on the board. It lives in this
 * browser and nowhere else. Signing the board hands the games over one by one,
 * through the same endpoint and the same replay check as any other match.
 */

import { LADDER, LADDER_BY_ID, type Rung } from "@/lib/ataxx/ladder";

export type FinishedGame = {
  opponentId: string;
  moves: (number[] | null)[];
  startingPlayer: 1 | -1;
  engineFailures: number;
  durationMs: number;
  outcome: "win" | "loss" | "draw";
};

type Wins = Record<string, number>;

const GAMES_KEY = "ataxx-arena-guest-games";
const RIVAL_KEY = "ataxx-arena-rival";
/** About a kilobyte each; the oldest go first. */
const MAX_GAMES = 100;

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode or a full quota: the game still plays, it is just not kept.
  }
}

export function readGuestGames(): FinishedGame[] {
  try {
    const parsed: unknown = JSON.parse(read(GAMES_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (game): game is FinishedGame =>
        Boolean(game) &&
        LADDER_BY_ID.has(game.opponentId) &&
        Array.isArray(game.moves)
    );
  } catch {
    return [];
  }
}

export function addGuestGame(game: FinishedGame): FinishedGame[] {
  const games = [...readGuestGames(), game].slice(-MAX_GAMES);
  write(GAMES_KEY, JSON.stringify(games));
  return games;
}

export function winsOf(games: readonly FinishedGame[]): Wins {
  const wins: Wins = {};
  for (const game of games) {
    if (game.outcome !== "win") continue;
    wins[game.opponentId] = (wins[game.opponentId] ?? 0) + 1;
  }
  return wins;
}

export function addWins(left: Wins, right: Wins): Wins {
  const total = { ...left };
  for (const [id, count] of Object.entries(right)) {
    total[id] = (total[id] ?? 0) + count;
  }
  return total;
}

export function postMatch(game: FinishedGame) {
  return fetch("/api/arena/match", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      opponentId: game.opponentId,
      moves: game.moves,
      startingPlayer: game.startingPlayer,
      engineFailures: game.engineFailures,
      durationMs: game.durationMs
    })
  });
}

let handover: Promise<Wins | null> | null = null;

/**
 * Send the games kept here to the signed-in player. Returns the server's win
 * count after the last one, or null when nothing was stored. Each game leaves
 * the browser only once the server has answered for it, so an interrupted
 * handover resumes on the next visit instead of losing or repeating games.
 */
export function handOverGuestGames(): Promise<Wins | null> {
  handover ??= (async () => {
    let wins: Wins | null = null;
    let games = readGuestGames();
    while (games.length > 0) {
      const response = await postMatch(games[0]).catch(() => null);
      // 422 is a game the server will never accept. Anything else can wait.
      if (!response || (!response.ok && response.status !== 422)) break;
      if (response.ok) {
        wins = ((await response.json()) as { wins?: Wins }).wins ?? wins;
      }
      games = games.slice(1);
      write(GAMES_KEY, JSON.stringify(games));
    }
    return wins;
  })().finally(() => {
    handover = null;
  });
  return handover;
}

/** The rival this browser last sat down against, so returning resumes there. */
export function readLastRival(): Rung {
  return LADDER_BY_ID.get(read(RIVAL_KEY) ?? "") ?? LADDER[0];
}

export function rememberRival(id: string) {
  write(RIVAL_KEY, id);
}
