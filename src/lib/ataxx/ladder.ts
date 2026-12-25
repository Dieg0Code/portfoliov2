/**
 * Every rival that ever played this game, in the order they existed.
 *
 * First the six heuristics, which predate the first neural network. Then the
 * trained checkpoints, chronologically, which means difficulty does not rise
 * steadily: LASTRE is weaker than CENTINELA because LASTRE was a failed run.
 *
 * Labels are the nicknames the ataxx-zero-ai repo uses in its README, its
 * postmortems and its checkpoint files. The ids are older internal codenames:
 * they name the served models and every stored match, so they stay as they are.
 */

import type { HeuristicLevel } from "@/lib/ataxx/heuristics";

export type Locale = "es" | "en";

export type Rung = {
  /** Stable identifier: used by the API and the results table. Never shown. */
  id: string;
  label: string;
  /** One short sentence. The portrait and the chart say the rest. */
  line: Record<Locale, string>;
} & (
  | {
      /** Runs in the browser. */
      kind: "heuristic";
      engine: HeuristicLevel;
    }
  | {
      /** Served by the inference function; `engine` is its id there. */
      kind: "model";
      engine: string;
      /** Average score against the heuristics, from the registry. */
      composite: number;
      postmortem?: string;
    }
);

const POSTMORTEM_BASE =
  "https://github.com/Dieg0Code/ataxx-zero-ai/blob/main/src/model/docs/postmortem";

export const LADDER: ReadonlyArray<Rung> = [
  {
    id: "easy",
    label: "EASY",
    kind: "heuristic",
    engine: "easy",
    line: { es: "Juega casi al azar.", en: "Plays almost at random." }
  },
  {
    id: "normal",
    label: "NORMAL",
    kind: "heuristic",
    engine: "normal",
    line: { es: "Casi siempre ve la mejor captura.", en: "Nearly always sees the best capture." }
  },
  {
    id: "hard",
    label: "HARD",
    kind: "heuristic",
    engine: "hard",
    line: { es: "Piensa en tu respuesta.", en: "Thinks about your reply." }
  },
  {
    id: "apex",
    label: "APEX",
    kind: "heuristic",
    engine: "apex",
    line: { es: "Mira dos jugadas adelante.", en: "Looks two moves ahead." }
  },
  {
    id: "gambit",
    label: "GAMBIT",
    kind: "heuristic",
    engine: "gambit",
    line: { es: "Salta, presiona, se expone.", en: "Jumps, presses, takes risks." }
  },
  {
    id: "sentinel",
    label: "SENTINEL",
    kind: "heuristic",
    engine: "sentinel",
    line: { es: "Sólida, agrupada, al centro.", en: "Solid, grouped, central." }
  },
  {
    id: "golem",
    label: "BOGO",
    kind: "model",
    engine: "golem",
    composite: 0.0,
    postmortem: `${POSTMORTEM_BASE}/01/README.md`,
    line: {
      es: "Solo aprendió a ir y volver.",
      en: "Only learned to go back and forth."
    }
  },
  {
    id: "espectro",
    label: "REFLEJO",
    kind: "model",
    engine: "espectro",
    composite: 0.0,
    postmortem: `${POSTMORTEM_BASE}/02/README.md`,
    line: {
      es: "Parecía pensar. Era un bug.",
      en: "It seemed to think. It was a bug."
    }
  },
  {
    id: "icaro",
    label: "CHISPAZO",
    kind: "model",
    engine: "icaro",
    composite: 0.0,
    line: {
      es: "Se apagó en la iteración 11 de 220.",
      en: "Went out at iteration 11 of 220."
    }
  },
  {
    id: "augur",
    label: "APRENDIZ",
    kind: "model",
    engine: "augur",
    composite: 0.0,
    postmortem: `${POSTMORTEM_BASE}/03/README.md`,
    line: {
      es: "Lee el tablero, aún no presiona.",
      en: "Reads the board, cannot press yet."
    }
  },
  {
    id: "augur-ocaso",
    label: "APRENDIZ TARDÍO",
    kind: "model",
    engine: "augur-ocaso",
    composite: 0.0,
    postmortem: `${POSTMORTEM_BASE}/03/README.md`,
    line: {
      es: "Diez iteraciones más. Nada nuevo.",
      en: "Ten more iterations. Nothing new."
    }
  },
  {
    id: "cerbero",
    label: "CENTINELA",
    kind: "model",
    engine: "cerbero",
    composite: 0.667,
    postmortem: `${POSTMORTEM_BASE}/05/README.md`,
    line: {
      es: "Solo aprendió a ganarle a SENTINEL.",
      en: "Only learned to beat SENTINEL."
    }
  },
  {
    id: "leteo",
    label: "AMNESIA",
    kind: "model",
    engine: "leteo",
    composite: 0.75,
    postmortem: `${POSTMORTEM_BASE}/04/README.md`,
    line: {
      es: "Partió de CENTINELA y empeoró.",
      en: "Started from CENTINELA and got worse."
    }
  },
  {
    id: "legion",
    label: "LIGA",
    kind: "model",
    engine: "legion",
    composite: 0.667,
    line: {
      es: "Entrenó contra versiones de sí misma.",
      en: "Trained against versions of itself."
    }
  },
  {
    id: "quimera",
    label: "ESPEJISMO",
    kind: "model",
    engine: "quimera",
    composite: 0.694,
    postmortem: `${POSTMORTEM_BASE}/06/README.md`,
    line: {
      es: "Más entrenamiento, el mismo techo.",
      en: "More training, the same ceiling."
    }
  },
  {
    id: "cisma",
    label: "PARALELO",
    kind: "model",
    engine: "cisma",
    composite: 0.694,
    postmortem: `${POSTMORTEM_BASE}/07/README.md`,
    line: {
      es: "Desde cero, el mismo techo.",
      en: "From scratch, the same ceiling."
    }
  },
  {
    id: "plomo",
    label: "LASTRE",
    kind: "model",
    engine: "plomo",
    composite: 0.044,
    postmortem: `${POSTMORTEM_BASE}/08/README.md`,
    line: {
      es: "Una pieza auxiliar la hundió.",
      en: "An auxiliary head sank it."
    }
  },
  {
    id: "ariete",
    label: "ASEDIO",
    kind: "model",
    engine: "ariete",
    composite: 0.236,
    postmortem: `${POSTMORTEM_BASE}/09/README.md`,
    line: {
      es: "La primera que me puso en aprietos.",
      en: "The first one to put me under pressure."
    }
  },
  {
    id: "vispera",
    label: "UMBRAL",
    kind: "model",
    engine: "vispera",
    composite: 0.486,
    postmortem: `${POSTMORTEM_BASE}/10/README.md`,
    line: {
      es: "Rompió el techo histórico.",
      en: "Broke the long-standing ceiling."
    }
  },
  {
    id: "vertice",
    label: "FULCRO",
    kind: "model",
    engine: "vertice",
    composite: 0.484,
    line: {
      es: "El doble de búsqueda no bastó.",
      en: "Twice the search was not enough."
    }
  },
  {
    id: "nemesis",
    label: "NÉMESIS",
    kind: "model",
    engine: "nemesis",
    composite: 0.975,
    postmortem: `${POSTMORTEM_BASE}/12/README.md`,
    line: {
      es: "Casi nadie le gana.",
      en: "Hardly anyone beats it."
    }
  },
  {
    id: "nemesis-192",
    label: "NÉMESIS · 192",
    kind: "model",
    engine: "nemesis-192",
    composite: 0.975,
    postmortem: `${POSTMORTEM_BASE}/12/README.md`,
    line: {
      es: "Le ganó 11 de 12 a NÉMESIS.",
      en: "Beat NÉMESIS 11 out of 12."
    }
  }
];

export const LADDER_BY_ID = new Map(LADDER.map((rung) => [rung.id, rung]));

/**
 * How many different rivals a player has beaten at least once. Every rival is
 * open from the start, so breadth is the only progress there is to measure.
 */
export function rivalsBeaten(wins: Readonly<Record<string, number>>): number {
  return LADDER.filter((rung) => (wins[rung.id] ?? 0) > 0).length;
}
