"use client";

import { useEffect, useRef } from "react";

import { SALTO_WATER as water } from "./salto-water";

/* The falls, the foam, the current and the ripples, drawn on one canvas.
   The engraving has some 5,000 strokes and the browser cuts them all again
   whenever something moves above them, so it is copied once to a still canvas
   that takes the place of the image. */

const WIDTH = 1200;
const HEIGHT = 170;
const FRAME = 1000 / 30;
/* A calm moment to hold when the visitor asked for no motion. */
const STILL = 2.4;

/* Ink with gaps in it; the gaps travel down with the water. */
const DASHES = [
  [11, 6, 4, 9],
  [15, 5, 2, 8],
  [6, 11, 3, 10]
];

const paths = (list: readonly string[]) => list.map((d) => new Path2D(d));

const placed = (
  path: Path2D,
  x: number,
  y: number,
  scaleX: number,
  scaleY: number
) => {
  const moved = new Path2D();
  moved.addPath(path, new DOMMatrix([scaleX, 0, 0, scaleY, x, y]));
  return moved;
};

export function SaltoWaterCanvas({ plate }: { plate: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stillRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const still = stillRef.current;
    if (!canvas || !ctx || !still) return;

    const engraving = new Image();
    const copyPlate = () => {
      if (!engraving.complete || !engraving.naturalWidth || !canvas.width)
        return;
      still.width = canvas.width;
      still.height = canvas.height;
      still
        .getContext("2d")
        ?.drawImage(engraving, 0, 0, still.width, still.height);
      still.dataset.ready = "";
    };
    engraving.onload = copyPlate;
    engraving.src = plate;

    const token = (name: string) =>
      getComputedStyle(canvas).getPropertyValue(name).trim();
    const ink = token("--plate-ink");
    const paper = token("--plate-paper");
    const violet = token("--plate-machine");

    const river = paths(water.river);
    const free = paths(water.free);
    const rings = paths(water.rings);
    const wash = paths(water.wash);
    const current = paths(water.current);
    const glints = paths(water.glints);
    const puffs = water.puffs.map(([x, y, d]) => ({
      x: Number(x),
      y: Number(y),
      path: new Path2D(d)
    }));

    const strands = (
      list: Path2D[],
      t: number,
      speed: number,
      width: number
    ) => {
      ctx.strokeStyle = ink;
      list.forEach((path, i) => {
        const heavy = i % 3 === 2;
        ctx.lineWidth = heavy ? width * 1.75 : width;
        ctx.setLineDash(DASHES[i % 3]);
        /* Uneven speeds, so no two strands fall into step. */
        ctx.lineDashOffset = -(t * speed * (1 + ((i * 7) % 5) * 0.09) + i * 11);
        ctx.stroke(path);
      });
      ctx.setLineDash([]);
    };

    const ripples = (
      list: Path2D[],
      t: number,
      seconds: number,
      x: number,
      y: number,
      colour: string,
      width: number
    ) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      list.forEach((path, i) => {
        const age = (t / seconds + i / list.length) % 1;
        const size = 0.7 + age * 1.9;
        ctx.globalAlpha = Math.min(1, age * 8) * (1 - age) ** 1.3;
        ctx.stroke(placed(path, x + age * 6, y + age * 2.5, size, size * 1.1));
      });
      ctx.globalAlpha = 1;
    };

    const draw = (t: number, frozen: boolean) => {
      const scale = canvas.width / WIDTH;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (!frozen) {
        /* Paper-coloured gaps slide over the engraved lines: the pool drifts. */
        ctx.strokeStyle = paper;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([16, 34, 7, 43]);
        current.forEach((path, i) => {
          ctx.lineDashOffset = -(t * (13 + ((i * 3) % 4) * 3) + i * 29);
          ctx.stroke(path);
        });
        ctx.setLineDash([]);
      }

      strands(river, t, 36, 0.65);
      strands(free, t, 30, 0.5);

      if (!frozen) {
        ripples(wash, t, 5.4, 162, 143, ink, 0.5);
        ripples(rings, t, 6.8, 273, 140.5, violet, 0.95);
      }

      ctx.fillStyle = paper;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.6;
      puffs.forEach(({ x, y, path }, i) => {
        const swell =
          Math.sin(t * (3.1 + ((i * 7) % 5) * 0.35) + i * 2.1) * 0.6 +
          Math.sin(t * 5.3 + i * 4.7) * 0.4;
        const puff = placed(
          path,
          x + Math.sin(t * 1.7 + i) * 0.7,
          y,
          0.95 + swell * 0.09,
          0.92 + swell * 0.2
        );
        ctx.fill(puff);
        ctx.stroke(puff);
      });

      if (!frozen) {
        ctx.strokeStyle = violet;
        ctx.lineWidth = 1.3;
        glints.forEach((path, i) => {
          const age = (t / 11 + i * 0.37) % 1;
          ctx.globalAlpha = Math.sin(age * Math.PI) ** 2 * 0.9;
          ctx.stroke(placed(path, age * 46 - 23, 0, 1, 1));
        });
        ctx.globalAlpha = 1;
      }
    };

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let request = 0;
    let last = 0;
    const tick = (now: number) => {
      request = requestAnimationFrame(tick);
      if (now - last < FRAME - 2) return;
      last = now;
      draw(now / 1000, false);
    };
    const start = () => {
      cancelAnimationFrame(request);
      if (motion.matches) draw(STILL, true);
      else request = requestAnimationFrame(tick);
    };

    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      copyPlate();
      /* The arena hides the header: nothing to draw, nothing to spend. */
      if (width > 0) start();
      else cancelAnimationFrame(request);
    });
    resize.observe(canvas);
    motion.addEventListener("change", start);

    return () => {
      cancelAnimationFrame(request);
      engraving.onload = null;
      resize.disconnect();
      motion.removeEventListener("change", start);
    };
  }, [plate]);

  return (
    <>
      <canvas ref={stillRef} className="salto__still" aria-hidden="true" />
      <canvas ref={ref} className="salto__water" aria-hidden="true" />
    </>
  );
}
