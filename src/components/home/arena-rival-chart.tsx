"use client";

import { memo, useEffect, useRef, useState, type PointerEvent } from "react";
import { ArenaRivalThumb } from "@/components/home/arena-rival-portrait";
import { LADDER, type Rung } from "@/lib/ataxx/ladder";

const WIDTH = 440;
const HEIGHT = 132;
const FLOOR = 116;
const CEILING = 26;
const RULES = LADDER.filter((rung) => rung.kind === "heuristic").length;

/* The gap keeps the rules, which have no score, off the curve that does. */
const xOf = (index: number) => 12 + index * 19.1 + (index >= RULES ? 15 : 0);
const yOf = (rung: Rung) =>
  FLOOR - (rung.kind === "model" ? rung.composite : 0) * (FLOOR - CEILING);

const NODES = LADDER.map((rung, index) => ({
  rung,
  x: xOf(index),
  y: yOf(rung)
}));

const CURVE = NODES.filter(({ rung }) => rung.kind === "model")
  .map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
  .join("");

type ArenaRivalChartProps = {
  selectedId: string;
  /** Ids beaten at least once, joined, so the memo compares one string. */
  beatenIds: string;
  label: string;
  onSelect: (rung: Rung) => void;
};

/**
 * The whole genealogy as one drawing, and the control that picks a rival.
 *
 * Left to right is the order they existed; height is the score each network
 * got against the six rules. Beaten rivals take the player's colour, the same
 * thing that happens to a piece on the board.
 *
 * It is scrubbed: press anywhere, slide, and the nearest rival is chosen when
 * you let go. Underneath, it is a plain radio group for keyboards and readers.
 * Twenty-two points are too small for a thumb, so on a phone that same group
 * is what shows: a strip of figures to swipe through.
 */
export const ArenaRivalChart = memo(function ArenaRivalChart({
  selectedId,
  beatenIds,
  label,
  onSelect
}: ArenaRivalChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const [hinted, setHinted] = useState<number | null>(null);
  const beaten = new Set(beatenIds.split(" "));
  const selected = Math.max(
    0,
    NODES.findIndex(({ rung }) => rung.id === selectedId)
  );
  const marked = NODES[hinted ?? selected];

  // Moves the strip only. scrollIntoView would drag the whole panel along.
  useEffect(() => {
    const strip = stripRef.current;
    const chosen = strip?.children[selected];
    if (!strip || !(chosen instanceof HTMLElement)) return;
    strip.scrollTo({
      left: chosen.offsetLeft - (strip.clientWidth - chosen.offsetWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth"
    });
  }, [selected]);

  const nearest = (event: PointerEvent) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box) return selected;
    const x = ((event.clientX - box.left) / box.width) * WIDTH;
    return NODES.reduce(
      (best, node, index) =>
        Math.abs(node.x - x) < Math.abs(NODES[best].x - x) ? index : best,
      0
    );
  };

  return (
    <fieldset className="arena-chart">
      <legend>{label}</legend>

      <div className="arena-chart__radios" ref={stripRef}>
        {LADDER.map((rung) => (
          <label key={rung.id} data-beaten={beaten.has(rung.id) || undefined}>
            <input
              type="radio"
              name="arena-rival"
              aria-label={rung.label}
              checked={rung.id === selectedId}
              onChange={() => onSelect(rung)}
            />
            <ArenaRivalThumb id={rung.id} />
          </label>
        ))}
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setHinted(nearest(event));
        }}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" || event.buttons > 0) {
            setHinted(nearest(event));
          }
        }}
        onPointerUp={(event) => {
          onSelect(NODES[nearest(event)].rung);
          setHinted(null);
        }}
        onPointerCancel={() => setHinted(null)}
        onPointerLeave={() => setHinted(null)}
      >
        <path className="arena-chart__floor" d={`M4 ${FLOOR}H${WIDTH - 4}`} />
        <path className="arena-chart__curve" pathLength="1" d={CURVE} />

        <g
          className="arena-chart__cursor"
          style={{ transform: `translateX(${marked.x}px)` }}
        >
          <path d={`M0 18V${HEIGHT - 4}`} />
        </g>

        {NODES.map(({ rung, x, y }, index) => {
          const className = [
            "arena-chart__node",
            beaten.has(rung.id) ? "is-beaten" : "",
            index === selected ? "is-selected" : "",
            index === hinted ? "is-hinted" : ""
          ]
            .filter(Boolean)
            .join(" ");
          return rung.kind === "heuristic" ? (
            <rect key={rung.id} className={className} x={x - 4} y={y - 4} width="8" height="8" />
          ) : (
            <circle key={rung.id} className={className} cx={x} cy={y} r="4.5" />
          );
        })}

        {hinted !== null ? (
          <text
            x={Math.min(WIDTH - 4, Math.max(4, marked.x))}
            y="12"
            textAnchor={
              marked.x < 60 ? "start" : marked.x > WIDTH - 60 ? "end" : "middle"
            }
          >
            {marked.rung.label}
          </text>
        ) : null}
      </svg>
    </fieldset>
  );
});
