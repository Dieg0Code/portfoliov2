"use client";

import Image from "next/image";
import { useState } from "react";

import { ProjectFlipCard } from "@/components/home/project-flip-card";

type Props = {
  locale: "es" | "en";
  flipped: boolean;
  onFlippedChange: (flipped: boolean) => void;
  releaseLabel: string;
  status: string;
  stack: string;
};

const BASE = "/projects/geogreen/";

const SHOTS = [
  {
    video: `${BASE}prototipo.mp4`,
    src: `${BASE}prototipo-poster.webp`,
    position: "50% 12%",
    es: ["PROTOTIPO EN VIVO", "El semáforo cambia de verde a rojo al acercar un objeto al sensor."],
    en: ["LIVE PROTOTYPE", "The lights go from green to red as an object nears the sensor."]
  },
  {
    src: `${BASE}pantalla.webp`,
    position: "60% 50%",
    es: ["PANTALLA / 68 %", "Pantalla del prototipo con un nivel de llenado de 68 %."],
    en: ["DISPLAY / 68%", "The prototype's display showing a 68% fill level."]
  },
  {
    src: `${BASE}protoboard.webp`,
    position: "50% 50%",
    es: ["LED EN PROTOBOARD", "Una placa Arduino enciende un LED en una protoboard."],
    en: ["LED ON A BREADBOARD", "An Arduino board lights an LED on a breadboard."]
  },
  {
    src: `${BASE}placa.webp`,
    position: "50% 50%",
    es: ["PCB / DISEÑO 3D", "Render de la placa de circuito diseñada para GeoGreen."],
    en: ["PCB / 3D DESIGN", "Render of the circuit board designed for GeoGreen."]
  },
  {
    src: `${BASE}mapa.webp`,
    position: "50% 42%",
    es: ["APP / OSORNO", "Mapa de Osorno con contenedores según su nivel."],
    en: ["APP / OSORNO", "Map of Osorno with bins coloured by fill level."]
  },
  {
    src: `${BASE}cierre-2026.webp`,
    position: "0% 50%",
    es: ["CIERRE / 09.12.2026", "Diego presenta en la ceremonia de cierre."],
    en: ["CLOSING / 2026.12.09", "Diego presents at the closing ceremony."]
  }
] as const;

export function GeoGreenPhotoCard({ locale, ...card }: Props) {
  const [index, setIndex] = useState(0);
  const shot = SHOTS[index];
  const [caption, alt] = shot[locale];
  const es = locale === "es";

  return (
    <ProjectFlipCard
      {...card}
      project="geogreen"
      flipLabel={es ? "Girar la tarjeta y ver fotos de GeoGreen" : "Flip the card and see GeoGreen photos"}
      closeLabel={es ? "Volver a la tarjeta" : "Return to card"}
      title={`${index + 1} / ${SHOTS.length}`}
      cta={
        <span className="flip-cta" aria-hidden="true">
          <b>{es ? "VER FOTOS" : "SEE PHOTOS"}</b>
          <span className="flip-cta__cell geo-lights">
            <i />
            <i />
            <i />
          </span>
        </span>
      }
    >
      <button
        type="button"
        className="geo-shot"
        aria-label={`${alt} ${es ? "Ver la siguiente." : "See the next one."}`}
        onClick={() => setIndex((index + 1) % SHOTS.length)}
      >
        {/* Media waits for the first turn: most visitors never flip it. */}
        {!card.flipped ? null : "video" in shot ? (
          <video
            src={shot.video}
            poster={shot.src}
            style={{ objectPosition: shot.position }}
            autoPlay
            loop
            muted
            playsInline
          />
        ) : (
          <Image
            key={shot.src}
            src={shot.src}
            alt=""
            fill
            sizes="(max-width: 900px) 80vw, 320px"
            style={{ objectPosition: shot.position }}
          />
        )}
      </button>
      <footer className="geo-shot__caption" aria-live="polite">
        <span>{caption}</span>
        <i aria-hidden="true">→</i>
      </footer>
    </ProjectFlipCard>
  );
}
