"use client";

import { useEffect, useRef, type ReactNode } from "react";

type ProjectFlipCardProps = {
  project: "geogreen" | "aula" | "nem";
  flipped: boolean;
  onFlippedChange: (flipped: boolean) => void;
  releaseLabel: string;
  status: string;
  stack: string;
  flipLabel: string;
  closeLabel: string;
  /* Each project draws its own invitation; the shell only turns the card. */
  cta: ReactNode;
  title: ReactNode;
  children: ReactNode;
};

export function ProjectFlipCard({
  project,
  flipped,
  onFlippedChange,
  releaseLabel,
  status,
  stack,
  flipLabel,
  closeLabel,
  cta,
  title,
  children
}: ProjectFlipCardProps) {
  const frontRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasFlipped = useRef(flipped);

  /* The side facing away is inert, so focus has to travel with the turn. */
  useEffect(() => {
    if (wasFlipped.current === flipped) return;
    wasFlipped.current = flipped;
    (flipped ? closeRef : frontRef).current?.focus({ preventScroll: true });
  }, [flipped]);

  return (
    <section className="flip-card" data-project={project} data-flipped={flipped}>
      <div className="flip-card__inner">
        <button
          ref={frontRef}
          className="flip-card__face flip-card__front"
          type="button"
          onClick={() => onFlippedChange(true)}
          aria-label={flipLabel}
          aria-expanded={flipped}
          inert={flipped}
        >
          <span>{releaseLabel}</span>
          <strong>{status}</strong>
          <small>{stack}</small>
          {cta}
        </button>

        <div
          className="flip-card__face flip-card__back"
          inert={!flipped}
          onKeyDown={(event) => {
            if (event.key === "Escape") onFlippedChange(false);
          }}
        >
          <header>
            <span>{title}</span>
            <button
              ref={closeRef}
              type="button"
              aria-label={closeLabel}
              onClick={() => onFlippedChange(false)}
            >
              ×
            </button>
          </header>
          {children}
        </div>
      </div>
    </section>
  );
}
