"use client";

import { useState, type FormEvent } from "react";

import { ProjectFlipCard } from "@/components/home/project-flip-card";

type Props = {
  locale: "es" | "en";
  flipped: boolean;
  onFlippedChange: (flipped: boolean) => void;
  releaseLabel: string;
  status: string;
  stack: string;
};

type Memory = { hash: string; text: string; at: number };

const STORAGE_KEY = "portfolio.nem.memories";
const MAX_MEMORIES = 12;

const COPY = {
  es: {
    flip: "Girar la tarjeta y dejar un recuerdo",
    close: "Volver a la tarjeta",
    cta: "RECUÉRDAME",
    recall: "RECUERDOS",
    empty: "Escribe algo. Cierra la página. Vuelve otro día: seguirá aquí.",
    placeholder: "algo que recordar",
    input: "Tu recuerdo",
    note: "SOLO EN TU NAVEGADOR",
    forget: "OLVIDAR",
    failed: "Tu navegador no permite guardar."
  },
  en: {
    flip: "Flip the card and leave a memory",
    close: "Return to card",
    cta: "REMEMBER ME",
    recall: "MEMORIES",
    empty: "Write something. Close the page. Come back another day: it stays.",
    placeholder: "something to keep",
    input: "Your memory",
    note: "ONLY IN YOUR BROWSER",
    forget: "FORGET",
    failed: "Your browser does not allow saving."
  }
} as const;

const readMemories = (): Memory[] => {
  if (typeof window === "undefined") return [];
  try {
    const value: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? "[]"
    );
    if (!Array.isArray(value)) return [];
    return value.filter(
      (item): item is Memory =>
        typeof item?.hash === "string" &&
        typeof item?.text === "string" &&
        typeof item?.at === "number"
    );
  } catch {
    return [];
  }
};

/* Same idea as the real thing: the id covers the parent, so history chains. */
const hashMemory = async (parent: string, text: string, at: number) => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${parent}\n${at}\n${text}`)
  );
  return Array.from(new Uint8Array(digest).slice(0, 4), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
};

const formatAge = (at: number, now: number, locale: "es" | "en") => {
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const minutes = Math.round((at - now) / 60_000);
  if (minutes > -1) return locale === "es" ? "recién" : "just now";
  if (minutes > -60) return format.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return format.format(hours, "hour");
  return format.format(Math.round(hours / 24), "day");
};

export function NemMemoryCard({ locale, ...card }: Props) {
  const t = COPY[locale];
  const [memories, setMemories] = useState(readMemories);
  const [now, setNow] = useState(() => Date.now());
  const [draft, setDraft] = useState("");
  const [failed, setFailed] = useState(false);

  const save = (next: Memory[]) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setMemories(next);
      setFailed(false);
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  };

  const commit = async (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const at = Date.now();
    try {
      const hash = await hashMemory(memories[0]?.hash ?? "", text, at);
      setNow(at);
      if (save([{ hash, text, at }, ...memories].slice(0, MAX_MEMORIES))) {
        setDraft("");
      }
    } catch {
      setFailed(true);
    }
  };

  return (
    <ProjectFlipCard
      {...card}
      project="nem"
      onFlippedChange={(next) => {
        setNow(Date.now());
        card.onFlippedChange(next);
      }}
      flipLabel={t.flip}
      closeLabel={t.close}
      title="nem log"
      cta={
        <span className="flip-cta" aria-hidden="true">
          <b>{memories.length > 0 ? `${t.recall} · ${memories.length}` : t.cta}</b>
          <span className="flip-cta__cell nem-caret">
            $<i />
          </span>
        </span>
      }
    >
      {memories.length > 0 && !failed ? (
        <ol className="nem-log">
          {memories.map((memory) => (
            <li key={memory.hash}>
              <span>
                <b>{memory.hash}</b> {formatAge(memory.at, now, locale)}
              </span>
              <p>{memory.text}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="nem-log nem-log--empty">{failed ? t.failed : t.empty}</p>
      )}
      <form className="nem-prompt" onSubmit={commit}>
        <span aria-hidden="true">$</span>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          aria-label={t.input}
          placeholder={t.placeholder}
          maxLength={80}
          autoComplete="off"
        />
        <button type="submit" aria-label="nem commit">
          ↵
        </button>
      </form>
      <footer className="nem-note">
        <span>{t.note}</span>
        {memories.length > 0 ? (
          <button type="button" onClick={() => save([])}>
            {t.forget}
          </button>
        ) : null}
      </footer>
    </ProjectFlipCard>
  );
}
