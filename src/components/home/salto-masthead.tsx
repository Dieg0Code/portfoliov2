import { SaltoWaterCanvas } from "./salto-water-canvas";

/* The Salto de Riñinahue, where Diego comes from. The plate is drawn by
   scripts/horizon/falls.py. The moving water sits in its own layer, so the
   browser never repaints the engraving underneath. */

const PLATE = "/horizon/rininahue.svg";

const LABEL = {
  es: "Grabado del salto de Riñinahue: el río cae entre el bosque y, a su lado, un hilo de agua se descuelga delante de una cueva",
  en: "Engraving of the Riñinahue falls: the river drops through the forest and, beside it, a thread of water hangs in front of a cave"
} as const;

type SaltoMastheadProps = {
  locale: "es" | "en";
  name: string;
  role: string;
  tools: string;
  since: string;
};

export function SaltoMasthead({
  locale,
  name,
  role,
  tools,
  since
}: SaltoMastheadProps) {
  return (
    <header className="salto">
      <div className="salto__plate" role="img" aria-label={LABEL[locale]}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="salto__engraving"
          src={PLATE}
          alt=""
          width={1200}
          height={170}
        />
        <SaltoWaterCanvas plate={PLATE} />
        <svg viewBox="0 0 1200 170" aria-hidden="true">
          <g className="salto__home">
            <path d="M286 144v13h10" />
            <text x="301" y="160.5">
              <tspan>SALTO DE </tspan>RIÑINAHUE
            </text>
          </g>
        </svg>
      </div>

      <div className="salto__title">
        <h1 id="prototype-title">{name}</h1>
        <p>{role}</p>
        <small>
          {tools} <span>{since}</span>
        </small>
      </div>
    </header>
  );
}
