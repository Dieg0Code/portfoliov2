import { memo, useEffect, useMemo, useRef } from "react";
import type { Rung } from "@/lib/ataxx/ladder";

/** Every figure fits a circle of this radius centred on 0,0. */
const R = 96;
const TURN = Math.PI * 2;

type Point = readonly [number, number];

const n = (value: number) => value.toFixed(2);
const times = (count: number, draw: (index: number) => string) =>
  Array.from({ length: count }, (_, index) => draw(index)).join("");
const line = (points: readonly Point[]) =>
  points.map(([x, y], index) => `${index ? "L" : "M"}${n(x)} ${n(y)}`).join("");
const polar = (radius: number, angle: number): Point => [
  radius * Math.sin(angle),
  -radius * Math.cos(angle)
];

/** A closed curve given by its radius at every angle. */
const loop = (radiusAt: (angle: number) => number, steps = 240) =>
  `${line(
    Array.from({ length: steps }, (_, index) => {
      const angle = (index / steps) * TURN;
      return polar(radiusAt(angle), angle);
    })
  )}Z`;

const ellipse = (cx: number, cy: number, rx: number, ry = rx, tilt = 0) => {
  const dx = rx * Math.cos(tilt);
  const dy = rx * Math.sin(tilt);
  const arc = `A${n(rx)} ${n(ry)} ${n((tilt * 360) / TURN)} 0 1`;
  return `M${n(cx - dx)} ${n(cy - dy)}${arc} ${n(cx + dx)} ${n(cy + dy)}${arc} ${n(cx - dx)} ${n(cy - dy)}Z`;
};

const square = (cx: number, cy: number, half: number, tilt = 0) =>
  `${line(
    [1, 3, 5, 7].map((eighth): Point => {
      const [x, y] = polar(half * Math.SQRT2, tilt + (eighth * TURN) / 8);
      return [cx + x, cy + y];
    })
  )}Z`;

/** The rosette of a banknote: `lobes` petals, woven by `threads` lines. */
const rosette = (lobes: number, threads: number, middle: number, reach: number) =>
  Array.from({ length: threads }, (_, thread) =>
    loop(
      (angle) =>
        middle + reach * Math.cos(lobes * angle + (thread / threads) * TURN)
    )
  );

/** Rings that start as a square and end as a circle. */
const squareToCircle = (ring: number, rings: number) => (angle: number) => {
  const roundness = ring / (rings - 1);
  const toSide = Math.max(Math.abs(Math.sin(angle)), Math.abs(Math.cos(angle)));
  return (16 + 80 * roundness) * (roundness + (1 - roundness) / toSide);
};

type Part = {
  d: string;
  /** One lap of what this part does while its rival thinks. Ends at rest. */
  lap?: Keyframe[];
  delay?: number;
};

type Figure = { parts: Part[]; duration: number };

const parts = (count: number, make: (index: number) => Part) =>
  Array.from({ length: count }, (_, index) => make(index));

/** There and back. */
const swing = (transform: string): Keyframe[] => [
  { transform: "none", easing: "ease-in-out" },
  { transform, easing: "ease-in-out" },
  { transform: "none" }
];

/** One way only, for a move that lands exactly on the figure again. */
const cycle = (transform: string, easing = "linear"): Keyframe[] => [
  { transform: "none", easing },
  { transform }
];

const DIM: Keyframe[] = [{ opacity: 1 }, { opacity: 0.1 }, { opacity: 1 }];

const DRAW: Keyframe[] = [
  { strokeDasharray: "0 1", easing: "ease-in-out" },
  { strokeDasharray: "1 0", offset: 0.6 },
  { strokeDasharray: "1 0" }
];

/**
 * One figure per rival, drawn from its own story, and one way of moving while
 * it thinks. Rules are made of squares. What was learned is made of curves.
 */
const FIGURES: Record<string, () => Figure> = {
  // Almost at random: nothing lines up, and it never settles.
  easy: () => ({
    duration: 1600,
    parts: [
      [-14, -10, 50, 0.2],
      [16, 12, 46, -0.35],
      [10, -22, 34, 0.62],
      [-24, 20, 30, -0.12],
      [20, 24, 20, 0.4],
      [-8, 2, 12, -0.6]
    ].map(([x, y, half, tilt], index) => ({
      d: square(x, y, half, tilt),
      lap: swing(
        `translate(${-x * 0.6}px, ${-y * 0.6}px) rotate(${index % 2 ? -50 : 70}deg)`
      )
    }))
  }),
  // Straight out to the best capture.
  normal: () => ({
    duration: 700,
    parts: [
      { d: square(0, 0, 68) },
      ...parts(7, (ring) => ({
        d: square(0, 0, 59.5 - ring * 8.5),
        lap: cycle(`scale(${(68 - ring * 8.5) / (59.5 - ring * 8.5)})`)
      }))
    ]
  }),
  // Your move one way, the reply the other.
  hard: () => ({
    duration: 2000,
    parts: [0, TURN / 8].map((tilt) => ({
      d: times(6, (ring) => square(0, 0, 66 - ring * 10, tilt)),
      lap: cycle(`rotate(${tilt ? -90 : 90}deg)`, "ease-in-out")
    }))
  }),
  // Each turn inside the one before: it winds deeper.
  apex: () => {
    const tilt = 0.12;
    const shrink = Math.cos(tilt) + Math.sin(tilt);
    return {
      duration: 2400,
      parts: parts(16, (ring) => ({
        d: square(0, 0, 68 / shrink ** ring, ring * tilt),
        lap: swing(`rotate(${ring * -13.75}deg)`)
      }))
    };
  },
  // Leaps forward and leaves its back open.
  gambit: () => ({
    duration: 1100,
    parts: parts(9, (step) => ({
      d: square(-56 + step * 12, 56 - step * 12, 8 + step * 3.4),
      lap: swing("translate(14px, -14px)"),
      delay: step * 70
    }))
  }),
  // Packed, and heaviest in the centre: it closes ranks.
  sentinel: () => ({
    duration: 1300,
    parts: parts(4, (distance) => ({
      d: times(49, (cell) => {
        const x = (cell % 7) - 3;
        const y = Math.floor(cell / 7) - 3;
        if (Math.max(Math.abs(x), Math.abs(y)) !== distance) return "";
        return times(4 - distance, (ring) => square(x * 20, y * 20, 9 - ring * 2.3));
      }),
      lap: DIM,
      delay: (3 - distance) * 160
    }))
  }),

  // BOGO: back and forth, back and forth.
  golem: () => ({
    duration: 1800,
    parts: parts(17, (step) => {
      const x = -50 + step * 6.25;
      return { d: ellipse(x, 0, 46), lap: swing(`translateX(${-2 * x}px)`) };
    })
  }),
  // REFLEJO: something above, and only its reflection moves below.
  espectro: () => ({
    duration: 1500,
    parts: [
      {
        d: times(9, (ring) => {
          const radius = R - ring * 10.5;
          return `M${n(-radius)} -4A${n(radius)} ${n(radius)} 0 0 1 ${n(radius)} -4`;
        })
      },
      ...parts(11, (row) => {
        const y = 5 + row * 8.4;
        const half = Math.sqrt(R * R - y * y) * (row % 2 ? 0.72 : 1);
        return {
          d: `M${n(-half)} ${n(y)}H${n(half)}`,
          lap: swing(`scaleX(${row % 2 ? 1.38 : 0.6})`),
          delay: row * 60
        };
      })
    ]
  }),
  // CHISPAZO: 220 iterations planned, 11 of them lit. The rest try to catch.
  icaro: () => ({
    duration: 1400,
    parts: parts(20, (group) => ({
      d: times(11, (tick) => {
        const angle = ((group * 11 + tick - 5) / 220) * TURN;
        return line([
          polar(group ? 60 : 8, angle),
          polar(group ? 68 : R - Math.abs(tick - 5) * 4, angle)
        ]);
      }),
      lap: DIM,
      delay: group * 70
    }))
  }),
  // APRENDIZ: the first figure anyone draws with a compass.
  augur: () => ({
    duration: 2000,
    parts: parts(6, (petal) => {
      const [x, y] = polar(48, (petal * TURN) / 6);
      return { d: ellipse(x, y, 48), lap: DRAW, delay: petal * 130 };
    })
  }),
  // APRENDIZ TARDÍO: the same figure, gone over ten more times.
  "augur-ocaso": () => ({
    duration: 2600,
    parts: parts(10, (pass) => ({
      d: times(6, (petal) => {
        const [x, y] = polar(48, (petal * TURN) / 6 + pass * 0.028);
        return ellipse(x, y, 48);
      }),
      lap: swing(`rotate(${pass * 4.4}deg)`)
    }))
  }),
  // CENTINELA: everything it knows circles one square rival.
  cerbero: () => ({
    duration: 2200,
    parts: parts(10, (ring) => ({
      d: loop(squareToCircle(ring, 10)),
      lap: ring ? cycle("rotate(90deg)", "ease-in-out") : undefined,
      delay: ring * 60
    }))
  }),
  // AMNESIA: CENTINELA with pieces missing, and the rest drifting.
  leteo: () => ({
    duration: 3000,
    parts: parts(10, (ring) => {
      const radiusAt = squareToCircle(ring, 10);
      return {
        d: times(3, (piece) => {
          const from = ring * 2.4 + (piece * TURN) / 3;
          const span = (0.12 + 0.07 * ((ring * 7 + piece * 4) % 3)) * TURN;
          return line(
            Array.from({ length: 90 }, (_, index) => {
              const angle = from + (index / 89) * span;
              return polar(radiusAt(angle), angle);
            })
          );
        }),
        lap: swing(`rotate(${(ring % 2 ? -1 : 1) * (30 + ((ring * 37) % 60))}deg)`)
      };
    })
  }),
  // LIGA: a circle of versions of itself, each taking the next one's seat.
  legion: () => ({
    duration: 1300,
    parts: parts(8, (version) => {
      const [x, y] = polar(60, (version * TURN) / 8);
      return {
        d: times(4, (ring) => ellipse(x, y, 36 - ring * 8.5)),
        lap: cycle("rotate(45deg)", "ease-in-out")
      };
    })
  }),
  // ESPEJISMO: two of the same, and a pattern that is not there.
  quimera: () => ({
    duration: 2600,
    parts: [-16, 16].map((x) => ({
      d: times(13, (ring) => ellipse(x, 0, 80 - ring * 6)),
      lap: swing(`translateX(${-2 * x}px)`)
    }))
  }),
  // PARALELO: the parallels of a globe.
  cisma: () => ({
    duration: 1500,
    parts: parts(15, (row) => {
      const latitude = ((row + 1) / 16 - 0.5) * Math.PI;
      const radius = R * Math.cos(latitude);
      return {
        d: ellipse(0, 88 * Math.sin(latitude), radius, radius * 0.3),
        lap: DIM,
        delay: row * 80
      };
    })
  }),
  // LASTRE: all the weight at the bottom, and still sinking.
  plomo: () => ({
    duration: 900,
    parts: [
      { d: ellipse(0, 0, R) },
      ...parts(14, (ring) => {
        const radius = R - ring * 6.6;
        const scale = (radius - 6.6) / radius;
        return {
          d: ellipse(0, R - radius, radius),
          lap: cycle(`translateY(${n(R * (1 - scale))}px) scale(${scale})`)
        };
      })
    ]
  }),
  // ASEDIO: closing in from every side.
  ariete: () => ({
    duration: 5200,
    parts: [
      {
        d: times(44, (arm) =>
          line(
            Array.from({ length: 24 }, (_, index) => {
              const way = index / 23;
              return polar(R - 76 * way, (arm / 44) * TURN + way * way * 2.2);
            })
          )
        ),
        // Eleven arms along is the same figure again.
        lap: cycle("rotate(90deg)")
      },
      { d: ellipse(0, 0, 20) }
    ]
  }),
  // UMBRAL: a doorway, and light coming through it.
  vispera: () => ({
    duration: 1400,
    parts: parts(10, (arch) => {
      const half = 66 - arch * 6.6;
      const foot = 74 - arch * 3;
      return {
        d: `M${n(-half)} ${n(foot)}V-24A${n(half)} ${n(half)} 0 0 1 ${n(half)} -24V${n(foot)}Z`,
        lap: DIM,
        delay: (9 - arch) * 90
      };
    })
  }),
  // FULCRO: one point, and everything tipping on it.
  vertice: () => ({
    duration: 2200,
    parts: parts(17, (index) => {
      const tilt = ((index - 8) / 8) * 0.62;
      return {
        d: ellipse(0, 0, R, 20, tilt),
        lap: swing(`rotate(${n((-2 * tilt * 360) / TURN)}deg)`)
      };
    })
  }),
  // NÉMESIS: twelve layers weaving, no loose thread.
  nemesis: () => ({
    duration: 2600,
    parts: rosette(12, 10, 64, 32).map((d, thread) => ({
      d,
      lap: cycle(`rotate(${thread % 2 ? -30 : 30}deg)`)
    }))
  }),
  // NÉMESIS · 192: the same, with another one turning inside.
  "nemesis-192": () => ({
    duration: 2600,
    parts: [
      { d: rosette(12, 12, 74, 22).join(""), lap: cycle("rotate(30deg)") },
      { d: rosette(12, 12, 32, 18).join(""), lap: cycle("rotate(-30deg)") }
    ]
  })
};

/** The same figure as one still line, small enough to choose from. */
export const ArenaRivalThumb = memo(function ArenaRivalThumb({ id }: { id: string }) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true">
      <path d={FIGURES[id]?.().parts.map(({ d }) => d).join("")} />
    </svg>
  );
});

type ArenaRivalPortraitProps = {
  rung: Rung;
  thinking: boolean;
  beaten: boolean;
};

/** Who you are playing. It moves in its own way while it thinks. */
export const ArenaRivalPortrait = memo(function ArenaRivalPortrait({
  rung,
  thinking,
  beaten
}: ArenaRivalPortraitProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const figure = useMemo(() => FIGURES[rung.id]?.(), [rung.id]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!thinking || !svg || !figure) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const laps = figure.parts.flatMap(({ lap, delay }, index) =>
      lap
        ? svg.children[index].animate(lap, {
            delay,
            duration: figure.duration,
            iterations: Infinity
          })
        : []
    );
    return () => {
      // Finish the lap under way, so it comes to rest instead of jumping.
      for (const lap of laps) {
        const current = lap.effect?.getComputedTiming().currentIteration;
        if (typeof current === "number") {
          lap.effect?.updateTiming({ iterations: current + 1 });
        } else {
          lap.cancel();
        }
      }
    };
  }, [figure, thinking]);

  return (
    <svg
      key={rung.id}
      ref={svgRef}
      className="arena-portrait"
      viewBox="-100 -100 200 200"
      data-beaten={beaten || undefined}
      aria-hidden="true"
    >
      {figure?.parts.map(({ d }, index) => (
        <path key={index} pathLength="1" d={d} />
      ))}
    </svg>
  );
});
