"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties
} from "react";
import {
  BOARD_SIZE,
  CELL_COUNT,
  EMPTY,
  PLAYER_1,
  PLAYER_2,
  boardFromHistory,
  columnOf,
  historyToWire,
  moveToIndices,
  rowOf,
  type HistoryEntry,
  type Move,
  type Player
} from "@/lib/ataxx/board";
import { requestOpponentMove, warmOpponent } from "@/lib/ataxx/arena-client";
import { LADDER, type Locale, type Rung } from "@/lib/ataxx/ladder";
import {
  addGuestGame,
  addWins,
  handOverGuestGames,
  newGameId,
  postMatch,
  readGuestGames,
  sendGuestGames,
  readLastRival,
  rememberRival,
  winsOf,
  type FinishedGame
} from "@/lib/ataxx/guest-games";
import { ArenaRivalPortrait } from "@/components/home/arena-rival-portrait";
import { ArenaRivalChart } from "@/components/home/arena-rival-chart";
import {
  ArenaStandings,
  type ArenaPlayer,
  type ArenaWins
} from "@/components/home/arena-standings";

type Result = "win" | "loss" | "draw";
type Outcome = Result | null;

const COPY = {
  es: {
    you: "Tú",
    previous: "Rival anterior",
    next: "Rival siguiente",
    chart: "Elige rival",
    yourTurn: "Tu turno",
    thinks: "Piensa",
    chooseTarget: "Elige dónde",
    thinking: "{label} piensa",
    win: "VICTORIA",
    loss: "DERROTA",
    draw: "EMPATE",
    fallback: "Sin señal. Juega HARD en su lugar.",
    rules:
      "A una casilla la ficha se copia, a dos salta. Al caer convierte a las vecinas.",
    moves: ["Copia", "Salta", "Convierte"],
    restart: "Jugar de nuevo",
    standings: "Tabla",
    close: "Volver",
    postmortem: "Postmortem"
  },
  en: {
    you: "You",
    previous: "Previous rival",
    next: "Next rival",
    chart: "Choose a rival",
    yourTurn: "Your turn",
    thinks: "Thinking",
    chooseTarget: "Choose where",
    thinking: "{label} is thinking",
    win: "VICTORY",
    loss: "DEFEAT",
    draw: "DRAW",
    fallback: "No signal. HARD plays in its place.",
    rules:
      "One square away a piece copies itself, two away it jumps. It converts the neighbours where it lands.",
    moves: ["Copy", "Jump", "Convert"],
    restart: "Play again",
    standings: "Table",
    close: "Back",
    postmortem: "Postmortem"
  }
} as const;

/**
 * The band from the project card: it crosses the middle row when the game ends,
 * and goes out the other side when pressed, to leave the final board in view.
 */
function ResultBand({ outcome, label }: { outcome: Result; label: string }) {
  const [leaving, setLeaving] = useState(false);
  return (
    <div
      className="arena-result"
      data-outcome={outcome}
      data-leaving={leaving || undefined}
    >
      <button type="button" disabled={leaving} onClick={() => setLeaving(true)}>
        {label}
      </button>
    </div>
  );
}

const NO_CELLS: ReadonlySet<number> = new Set();

function drawStartingPlayer(): Player {
  return Math.random() < 0.5 ? PLAYER_1 : PLAYER_2;
}

function isClone(from: number, to: number) {
  return (
    Math.max(
      Math.abs(rowOf(from) - rowOf(to)),
      Math.abs(columnOf(from) - columnOf(to))
    ) === 1
  );
}

function Chevron({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d={back ? "M10 3 5 8l5 5" : "m6 3 5 5-5 5"} />
    </svg>
  );
}

function RestartIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M12.7 5.2A5.5 5.5 0 1 0 13 10M10.2 2.8h3.2V6" />
    </svg>
  );
}

/** The whole game in three signs, until the first move is made. */
function Rules({ label, names }: { label: string; names: readonly string[] }) {
  return (
    <div className="arena-rules" role="img" aria-label={label}>
      {[
        // It stays, and there is another one beside it.
        <path key="copy" d="M19 8.4h2.4V6h1.2v2.4H25v1.2h-2.4V12h-1.2V9.6H19zM8 4a5 5 0 1 0 0 10A5 5 0 1 0 8 4m28 0a5 5 0 1 0 0 10 5 5 0 1 0 0-10" />,
        // It leaves its square empty and lands two away.
        <Fragment key="jump">
          <circle className="is-gone" cx="8" cy="9" r="5" />
          <path className="is-line" d="M9 2.5q13-4 24 1" />
          <path d="M36 4a5 5 0 1 0 0 10 5 5 0 1 0 0-10" />
        </Fragment>,
        // The one next to it is halfway to being yours.
        <Fragment key="convert">
          <path d="M16 4a5 5 0 1 0 0 10 5 5 0 1 0 0-10M28 4a5 5 0 0 0 0 10z" />
          <circle className="is-line" cx="28" cy="9" r="5" />
        </Fragment>
      ].map((sign, index) => (
        <span key={names[index]}>
          <svg viewBox="0 0 44 16" aria-hidden="true">
            {sign}
          </svg>
          {names[index]}
        </span>
      ))}
    </div>
  );
}

export function AtaxxArena({ locale }: { locale: Locale }) {
  const t = COPY[locale];

  const [player, setPlayer] = useState<ArenaPlayer | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [wins, setWins] = useState<ArenaWins>(() => winsOf(readGuestGames()));

  const [rung, setRung] = useState<Rung>(readLastRival);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [startingPlayer, setStartingPlayer] =
    useState<Player>(drawStartingPlayer);
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  /** The square under the pointer or the focus, to preview the move. */
  const [aimedCell, setAimedCell] = useState<number | null>(null);
  const [converted, setConverted] = useState<number[]>([]);
  const [thinking, setThinking] = useState(false);
  /** Substituted moves this game. Non-zero means the rival was stood in for. */
  const [engineFailures, setEngineFailures] = useState(0);
  const [showStandings, setShowStandings] = useState(false);

  const againRef = useRef<HTMLButtonElement>(null);
  const startedAtRef = useRef(0);
  const savedRef = useRef(false);

  const board = useMemo(
    () => boardFromHistory(history, startingPlayer),
    [history, startingPlayer]
  );
  const gameOver = useMemo(() => board.isGameOver(), [board]);
  const outcome: Outcome = useMemo(() => {
    if (!gameOver) return null;
    const result = board.resultForPlayerOne();
    if (result === 0) return "draw";
    return result === PLAYER_1 ? "win" : "loss";
  }, [board, gameOver]);

  const lastMove = history.findLast((entry) => entry !== null) ?? null;
  const yourTurn = !gameOver && !thinking && board.currentPlayer === PLAYER_1;

  const legalDestinations = useMemo(() => {
    if (selectedCell === null || board.currentPlayer !== PLAYER_1) {
      return NO_CELLS;
    }
    const destinations = new Set<number>();
    for (const move of board.getValidMoves(PLAYER_1)) {
      if (move[0] * BOARD_SIZE + move[1] === selectedCell) {
        destinations.add(move[2] * BOARD_SIZE + move[3]);
      }
    }
    return destinations;
  }, [board, selectedCell]);

  const humanCount = board.countPieces(PLAYER_1);
  const rivalCount = board.countPieces(PLAYER_2);

  const resetGame = useCallback(() => {
    setHistory([]);
    setStartingPlayer(drawStartingPlayer());
    setSelectedCell(null);
    setAimedCell(null);
    setConverted([]);
    setEngineFailures(0);
    savedRef.current = false;
  }, []);

  const selectRival = useCallback(
    (next: Rung) => {
      if (next.id === rung.id) return;
      setRung(next);
      rememberRival(next.id);
      resetGame();
    },
    [resetGame, rung.id]
  );

  useEffect(() => {
    if (history.length === 0) startedAtRef.current = Date.now();
  }, [history.length]);

  useEffect(() => {
    if (outcome) againRef.current?.focus({ preventScroll: true });
  }, [outcome]);

  // ---- session -----------------------------------------------------------

  /* The game on screen is never touched here: signing halfway through one
     must not cost you the game. */
  const adoptPlayer = useCallback((next: ArenaPlayer, stored: ArenaWins) => {
    const kept = readGuestGames();
    setPlayer(next);
    setWins(addWins(stored, winsOf(kept)));
    if (kept.length === 0) return;

    void handOverGuestGames()
      .then((merged) => {
        if (merged) setWins(addWins(merged, winsOf(readGuestGames())));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let live = true;
    fetch("/api/arena/session", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (live && payload?.player) {
          adoptPlayer(payload.player, payload.wins ?? {});
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (live) setSessionChecked(true);
      });
    return () => {
      live = false;
    };
  }, [adoptPlayer]);

  const handleSignOut = async () => {
    await fetch("/api/arena/session", { method: "DELETE" }).catch(
      () => undefined
    );
    setPlayer(null);
    setWins(winsOf(readGuestGames()));
  };

  // ---- opponent turn -----------------------------------------------------

  useEffect(() => {
    if (gameOver) return;

    // Whoever is to move has no legal move: the rules force a pass.
    if (!board.hasValidMoves()) {
      setHistory((current) => [...current, null]);
      return;
    }

    if (board.currentPlayer !== PLAYER_2) return;

    const controller = new AbortController();
    const historySnapshot = [...history];
    let live = true;

    setThinking(true);
    void (async () => {
      try {
        const response = await requestOpponentMove(
          rung,
          board,
          historySnapshot,
          startingPlayer,
          controller.signal
        );
        if (!live || controller.signal.aborted) return;

        if (response.source === "fallback") {
          // Recorded on the match so a substituted game is filterable later.
          setEngineFailures((count) => count + 1);
        }

        setConverted(
          response.move ? board.getConvertedCells(response.move) : []
        );
        const entry = response.move ? moveToIndices(response.move) : null;
        setHistory((current) =>
          current.length === historySnapshot.length
            ? [...current, entry]
            : current
        );
      } catch {
        // Aborted by unmount or a reset; nothing to recover.
      } finally {
        if (live) setThinking(false);
      }
    })();

    return () => {
      live = false;
      controller.abort();
      setThinking(false);
    };
    // `board` is derived from `history`, so history alone gates the effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history, gameOver, rung.id, startingPlayer]);

  // Warm the model you settle on, not every one you step past.
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => void warmOpponent(rung, controller.signal),
      350
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [rung]);

  // ---- match persistence -------------------------------------------------

  useEffect(() => {
    // Wait for the session answer, or a fast first game would be filed as a
    // guest's when it belongs to a player.
    if (!outcome || !sessionChecked || savedRef.current) return;
    savedRef.current = true;

    const game: FinishedGame = {
      id: newGameId(),
      opponentId: rung.id,
      moves: historyToWire(history),
      startingPlayer,
      engineFailures,
      durationMs: Date.now() - startedAtRef.current,
      outcome
    };

    if (!player) {
      setWins(winsOf(addGuestGame(game)));
      void sendGuestGames();
      return;
    }

    void postMatch(game)
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (payload?.wins) setWins(payload.wins);
      })
      .catch(() => undefined);
  }, [
    engineFailures,
    history,
    outcome,
    player,
    rung.id,
    sessionChecked,
    startingPlayer
  ]);

  // ---- interaction -------------------------------------------------------

  const handleCellClick = (index: number) => {
    if (!yourTurn) return;

    if (board.grid[index] === PLAYER_1) {
      setSelectedCell((current) => (current === index ? null : index));
      setAimedCell(null);
      return;
    }

    if (selectedCell === null || !legalDestinations.has(index)) return;

    const move: Move = [
      rowOf(selectedCell),
      columnOf(selectedCell),
      rowOf(index),
      columnOf(index)
    ];
    setConverted(board.getConvertedCells(move));
    setSelectedCell(null);
    setAimedCell(null);
    setHistory((current) => [...current, { from: selectedCell, to: index }]);
  };

  // ---- render ------------------------------------------------------------

  const rungIndex = LADDER.indexOf(rung);
  const previousRival = LADDER[rungIndex - 1];
  const nextRival = LADDER[rungIndex + 1];
  const beatenIds = LADDER.filter((entry) => wins[entry.id])
    .map((entry) => entry.id)
    .join(" ");

  const lastEntry = history.at(-1);
  // Everything here is on screen as light and movement; this is the same thing
  // for whoever is listening instead of looking.
  const spoken = (
    outcome
      ? t[outcome]
      : thinking
        ? t.thinking
        : selectedCell !== null
          ? t.chooseTarget
          : t.yourTurn
  ).replace("{label}", rung.label);

  return (
    <div className="arena" data-standings={showStandings || undefined}>
      <section className="arena-table">
        <header className="arena-duel" data-turn={outcome ?? (yourTurn ? "you" : "rival")}>
          <b>{humanCount}</b>
          {/* One signal for the turn: a piece and a word beside whoever has it. */}
          <strong key={yourTurn ? "you" : "rival"} aria-hidden="true">
            {outcome ? null : yourTurn ? t.yourTurn : t.thinks}
          </strong>
          <b>{rivalCount}</b>
          {/* One tick per square of the board. */}
          <div className="arena-duel__ground" aria-hidden="true">
            <i style={{ clipPath: `inset(0 ${100 - (humanCount / CELL_COUNT) * 100}% 0 0)` }} />
            <i style={{ clipPath: `inset(0 0 0 ${100 - (rivalCount / CELL_COUNT) * 100}%)` }} />
          </div>
          <output className="arena-spoken" aria-live="polite">
            {spoken}
          </output>
        </header>

        <div
          // The project card's own board, seated at full size.
          className="ataxx-mini-game__board arena-board"
          role="group"
          aria-label={`Ataxx, ${rung.label}`}
          onPointerLeave={() => setAimedCell(null)}
        >
          {Array.from({ length: CELL_COUNT }, (_, index) => {
            const cell = board.grid[index];
            const isLegal = legalDestinations.has(index);
            const isArrival = lastMove?.to === index;
            const isConverted = converted.includes(index);

            return (
              <button
                key={index}
                type="button"
                className={[
                  cell === PLAYER_1
                    ? "has-human"
                    : cell === PLAYER_2
                      ? "has-heuristic"
                      : "",
                  selectedCell === index ? "is-selected" : "",
                  isLegal ? "is-legal" : "",
                  lastMove?.from === index ? "is-origin" : "",
                  isArrival && lastMove
                    ? `is-arrival is-arrival--${isClone(lastMove.from, index) ? "clone" : "jump"}`
                    : "",
                  isConverted ? "is-converted" : ""
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={
                  isArrival && lastMove
                    ? ({
                        "--ataxx-move-x": `${(columnOf(lastMove.from) - columnOf(index)) * 131.58}%`,
                        "--ataxx-move-y": `${(rowOf(lastMove.from) - rowOf(index)) * 131.58}%`
                      } as CSSProperties)
                    : undefined
                }
                onClick={() => handleCellClick(index)}
                onPointerEnter={() => setAimedCell(index)}
                onFocus={() => setAimedCell(index)}
                disabled={!yourTurn || (cell !== PLAYER_1 && !isLegal)}
                aria-pressed={cell === PLAYER_1 ? selectedCell === index : undefined}
                aria-label={`${String.fromCharCode(65 + columnOf(index))}${rowOf(index) + 1}${
                  cell === PLAYER_1
                    ? `, ${t.you}`
                    : cell === PLAYER_2
                      ? `, ${rung.label}`
                      : ""
                }`}
              >
                {cell !== EMPTY ? (
                  <i
                    key={
                      isConverted || isArrival
                        ? `${cell}-${history.length}`
                        : `${cell}-stable`
                    }
                    className={
                      cell === PLAYER_1
                        ? "ataxx-piece ataxx-piece--human"
                        : "ataxx-piece ataxx-piece--heuristic"
                    }
                  />
                ) : null}
              </button>
            );
          })}

          <svg className="ataxx-move-feedback" viewBox="0 0 7 7" aria-hidden="true">
            {lastEntry ? (
              <line
                key={history.length}
                className={`ataxx-move-feedback__committed is-${
                  board.grid[lastEntry.to] === PLAYER_1 ? "human" : "heuristic"
                }`}
                x1={columnOf(lastEntry.from) + 0.5}
                y1={rowOf(lastEntry.from) + 0.5}
                x2={columnOf(lastEntry.to) + 0.5}
                y2={rowOf(lastEntry.to) + 0.5}
              />
            ) : null}
            {selectedCell !== null &&
            aimedCell !== null &&
            legalDestinations.has(aimedCell) ? (
              <>
                <line
                  className="ataxx-move-feedback__preview"
                  x1={columnOf(selectedCell) + 0.5}
                  y1={rowOf(selectedCell) + 0.5}
                  x2={columnOf(aimedCell) + 0.5}
                  y2={rowOf(aimedCell) + 0.5}
                />
                <circle
                  className="ataxx-move-feedback__target"
                  cx={columnOf(aimedCell) + 0.5}
                  cy={rowOf(aimedCell) + 0.5}
                  r="0.18"
                />
              </>
            ) : null}
          </svg>

          {outcome ? <ResultBand outcome={outcome} label={t[outcome]} /> : null}
        </div>

        <footer className="arena-table__foot">
          {history.length === 0 ? (
            <Rules label={t.rules} names={t.moves} />
          ) : (
            <button
              ref={againRef}
              type="button"
              className="arena-icon"
              data-primary={Boolean(outcome) || undefined}
              aria-label={t.restart}
              title={t.restart}
              onClick={resetGame}
            >
              <RestartIcon />
            </button>
          )}
        </footer>
      </section>

      <aside className="arena-rival">
        <nav className="arena-tools">
          <button
            type="button"
            className="arena-icon arena-tools__step"
            aria-label={t.previous}
            disabled={!previousRival}
            onClick={() => selectRival(previousRival)}
          >
            <Chevron back />
          </button>
          <button
            type="button"
            className="arena-icon arena-tools__step"
            aria-label={t.next}
            disabled={!nextRival}
            onClick={() => selectRival(nextRival)}
          >
            <Chevron />
          </button>
          <button
            type="button"
            className="arena-icon arena-tools__standings"
            onClick={() => setShowStandings((current) => !current)}
          >
            {showStandings ? t.close : t.standings}
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path
                d={showStandings ? "m3.5 3.5 9 9m0-9-9 9" : "M2.5 13V8.5M8 13V3m5.5 10V6"}
              />
            </svg>
          </button>
        </nav>

        {showStandings ? (
          <ArenaStandings
            locale={locale}
            player={player}
            ready={sessionChecked}
            wins={wins}
            onSignIn={adoptPlayer}
            onSignOut={handleSignOut}
          />
        ) : (
          <>
            <ArenaRivalPortrait
              rung={rung}
              thinking={!outcome && !yourTurn}
              beaten={Boolean(wins[rung.id])}
            />
            <header className="arena-name" key={rung.id}>
              <h2>{rung.label}</h2>
              {engineFailures > 0 ? (
                // Sticky once a move was substituted: this is no longer a clean
                // game against the rival on the card.
                <p role="status">{t.fallback}</p>
              ) : (
                <p>
                  {rung.line[locale]}
                  {rung.kind === "model" && rung.postmortem ? (
                    <a
                      href={rung.postmortem}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${t.postmortem}, ${rung.label}`}
                      title={t.postmortem}
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" />
                      </svg>
                    </a>
                  ) : null}
                </p>
              )}
            </header>
            <ArenaRivalChart
              selectedId={rung.id}
              beatenIds={beatenIds}
              label={t.chart}
              onSelect={selectRival}
            />
          </>
        )}
      </aside>
    </div>
  );
}
