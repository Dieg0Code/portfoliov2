import type { CSSProperties } from "react";

type ProjectId = "ataxx" | "aula" | "geogreen" | "nem";

type Props = {
  locale: "es" | "en";
  project: ProjectId;
  href: string;
  tabIndex: number;
};

/* What the open drawer holds: one piece of evidence per project, drawn at its
   real count, instead of a table of attributes. */
const COPY = {
  es: {
    code: "VER CÓDIGO",
    ataxx: "contra LIGA, la campeona anterior. 2 empates.",
    aula: ["La", "explicación", "también", "se", "lee."],
    aulaNote: "Subtítulos sobre cualquier programa.",
    geogreen: "estudiantes, 4 talleres y 4 mentorías.",
    nem: "Una decisión cambia. La anterior no se borra."
  },
  en: {
    code: "VIEW CODE",
    ataxx: "against LIGA, the previous champion. 2 draws.",
    aula: ["The", "explanation", "can", "also", "be", "read."],
    aulaNote: "Captions over any application.",
    geogreen: "students, 4 workshops and 4 mentoring sessions.",
    nem: "A decision changes. The old one is never erased."
  }
} as const;

const order = (index: number) => ({ "--i": index }) as CSSProperties;

const marks = (total: number, special = 0) =>
  Array.from({ length: total }, (_, index) => (
    <i
      key={index}
      style={order(index)}
      data-special={index >= total - special ? "true" : undefined}
    />
  ));

function Evidence({ locale, project }: Pick<Props, "locale" | "project">) {
  const t = COPY[locale];

  if (project === "ataxx") {
    return (
      <>
        <div className="evidence__row">
          <strong className="evidence__figure">38–0</strong>
          <span className="evidence__games" aria-hidden="true">
            {marks(40, 2)}
          </span>
        </div>
        <p>{t.ataxx}</p>
      </>
    );
  }

  if (project === "geogreen") {
    return (
      <>
        <div className="evidence__row">
          <strong className="evidence__figure">60</strong>
          <span className="evidence__bin" aria-hidden="true">
            {marks(60)}
          </span>
        </div>
        <p>{t.geogreen}</p>
      </>
    );
  }

  if (project === "aula") {
    return (
      <>
        <span className="evidence__voice" aria-hidden="true">
          {marks(28)}
        </span>
        <strong className="evidence__spoken">
          {t.aula.map((word, index) => (
            <span key={word} style={order(index)}>
              {word}{" "}
            </span>
          ))}
        </strong>
        <p>{t.aulaNote}</p>
      </>
    );
  }

  return (
    <>
      <svg className="evidence__history" viewBox="0 0 300 92" aria-hidden="true">
        <path className="evidence__line" pathLength="1" d="M14 66H102" />
        <path
          className="evidence__line evidence__line--old"
          d="M102 66H190"
        />
        <path
          className="evidence__line evidence__line--new"
          pathLength="1"
          d="M102 66C126 66 122 24 148 24H284"
        />
        {[
          [14, 66],
          [58, 66],
          [102, 66]
        ].map(([x, y], index) => (
          <circle key={x} cx={x} cy={y} r="7" style={order(index)} />
        ))}
        <g className="evidence__old" style={order(3)}>
          <circle cx="190" cy="66" r="7" />
          <path d="M180 76L200 56" />
        </g>
        {[172, 228, 284].map((x, index) => (
          <circle
            key={x}
            className="evidence__new"
            cx={x}
            cy="24"
            r={index === 2 ? 10 : 7}
            style={order(index + 4)}
          />
        ))}
      </svg>
      <p>{t.nem}</p>
    </>
  );
}

export function ProjectEvidence({ locale, project, href, tabIndex }: Props) {
  return (
    <div className="evidence" data-evidence={project} key={project}>
      <div className="evidence__body">
        <Evidence locale={locale} project={project} />
      </div>
      <a href={href} target="_blank" rel="noreferrer" tabIndex={tabIndex}>
        {COPY[locale].code} <span aria-hidden="true">↗</span>
      </a>
    </div>
  );
}
