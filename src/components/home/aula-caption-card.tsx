"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import qrcode from "qrcode-generator";

import { ProjectFlipCard } from "@/components/home/project-flip-card";

type Props = {
  locale: "es" | "en";
  flipped: boolean;
  onFlippedChange: (flipped: boolean) => void;
  releaseLabel: string;
  status: string;
  stack: string;
};

/* The project's own relay. This page takes the seat the desktop app normally
   has: it is the host, and the visitor's phone joins as the microphone. */
const RELAY = "aiep-relay-production.up.railway.app";
const MAX_RETRIES = 4;
const CAPTION_LINGER_MS = 6000;

const COPY = {
  es: {
    flip: "Girar la tarjeta y probar los subtítulos en vivo",
    close: "Volver a la tarjeta",
    cta: "SUBTITÚLAME",
    title: "EN VIVO",
    connecting: "CONECTANDO…",
    scan: "ESCANEA Y HABLA",
    live: "CELULAR CONECTADO",
    failed: "SIN CONEXIÓN",
    retry: "REINTENTAR",
    qr: "Código QR para usar un celular como micrófono",
    scanTouch: "ESCANEA CON OTRO CELULAR",
    idle: "Inicia la captura en el celular y habla.",
    stop: "Terminar subtítulos"
  },
  en: {
    flip: "Flip the card and try live captions",
    close: "Return to card",
    cta: "CAPTION ME",
    title: "LIVE",
    connecting: "CONNECTING…",
    scan: "SCAN AND SPEAK",
    live: "PHONE CONNECTED",
    failed: "NO CONNECTION",
    retry: "TRY AGAIN",
    qr: "QR code to use a phone as the microphone",
    scanTouch: "SCAN WITH ANOTHER PHONE",
    idle: "Start the capture on the phone and speak (Spanish).",
    stop: "Stop captions"
  }
} as const;

type RelayMessage = {
  type?: string;
  id?: string;
  state?: string;
  kind?: string;
  text?: string;
};

const parseMessage = (data: unknown): RelayMessage | null => {
  if (typeof data !== "string") return null;
  try {
    const value: unknown = JSON.parse(data);
    return value && typeof value === "object" ? (value as RelayMessage) : null;
  } catch {
    return null;
  }
};

const TOUCH_QUERY = "(hover: none) and (pointer: coarse)";
const subscribeTouch = (notify: () => void) => {
  const query = window.matchMedia(TOUCH_QUERY);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

/* The card itself continues the quiet zone around the code. */
const QUIET = 1;
const EYE = 7;
/* Bars of the voice mark, in modules, inside the 7x5 window at the centre. */
const VOICE = [2, 4, 3, 1.4];

function QrCode({ value, label }: { value: string; label: string }) {
  const { path, count } = useMemo(() => {
    /* Level M repairs far more than the voice mark hides. */
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    const total = qr.getModuleCount();
    const middle = (total - 1) / 2;
    let d = "";
    for (let row = 0; row < total; row += 1) {
      for (let column = 0; column < total; column += 1) {
        const isEye =
          (row < EYE && (column < EYE || column >= total - EYE)) ||
          (row >= total - EYE && column < EYE);
        const isMark =
          Math.abs(column - middle) <= 3 && Math.abs(row - middle) <= 2;
        if (isEye || isMark || !qr.isDark(row, column)) continue;
        d += `M${column + QUIET} ${row + QUIET}h1v1h-1z`;
      }
    }
    return { path: d, count: total };
  }, [value]);

  const size = count + QUIET * 2;
  const far = QUIET + count - EYE;

  return (
    <svg
      className="aula-qr"
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
    >
      <path className="aula-qr__ink" d={path} shapeRendering="crispEdges" />
      {[
        [QUIET, QUIET],
        [far, QUIET],
        [QUIET, far]
      ].map(([x, y]) => (
        <path
          key={`${x}-${y}`}
          className="aula-qr__eye"
          fillRule="evenodd"
          shapeRendering="crispEdges"
          d={`M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`}
        />
      ))}
      <g className="aula-qr__voice">
        {VOICE.map((height, index) => (
          <rect
            key={height}
            x={size / 2 - 2.7 + index * 1.5}
            y={(size - height) / 2}
            width={0.9}
            height={height}
          />
        ))}
      </g>
    </svg>
  );
}

export function AulaCaptionCard({ locale, ...card }: Props) {
  const { flipped, onFlippedChange } = card;
  const t = COPY[locale];
  const [sessionId, setSessionId] = useState("");
  const [phoneConnected, setPhoneConnected] = useState(false);
  const [failed, setFailed] = useState(false);
  const [caption, setCaption] = useState("");
  const lingerRef = useRef<number | undefined>(undefined);
  const isTouch = useSyncExternalStore(
    subscribeTouch,
    () => window.matchMedia(TOUCH_QUERY).matches,
    () => false
  );

  /* No socket until someone turns the card. Once a phone is paired, turning
     it back keeps the captions running over the rest of the site. */
  const active = !failed && (flipped || phoneConnected);

  useEffect(() => {
    if (!active) return;
    let disposed = false;
    let socket: WebSocket | null = null;
    let retryTimer: number | undefined;
    let retries = 0;
    let id = "";

    const connect = () => {
      /* Asking for the same id keeps an already scanned QR valid. */
      socket = new WebSocket(`wss://${RELAY}/ws/host${id ? `?cid=${id}` : ""}`);
      socket.onmessage = (event) => {
        if (disposed) return;
        const message = parseMessage(event.data);
        if (!message) return;
        if (message.type === "session" && message.id) {
          id = message.id;
          retries = 0;
          setSessionId(message.id);
        } else if (message.type === "status") {
          setPhoneConnected(message.state === "phone-connected");
          setCaption("");
        } else if (message.kind === "caption" && typeof message.text === "string") {
          setCaption(message.text.slice(-160));
          window.clearTimeout(lingerRef.current);
          lingerRef.current = window.setTimeout(
            () => setCaption(""),
            CAPTION_LINGER_MS
          );
        }
      };
      socket.onclose = () => {
        if (disposed) return;
        if (retries >= MAX_RETRIES) {
          setFailed(true);
          setPhoneConnected(false);
          return;
        }
        retries += 1;
        retryTimer = window.setTimeout(connect, 700 * retries);
      };
    };

    connect();
    return () => {
      disposed = true;
      window.clearTimeout(retryTimer);
      window.clearTimeout(lingerRef.current);
      socket?.close();
      setSessionId("");
      setPhoneConnected(false);
      setCaption("");
    };
  }, [active]);

  /* On a phone the screen would go dark halfway through the scan or the talk.
     The lock is dropped by the browser whenever the page is hidden. */
  useEffect(() => {
    if (!active || !isTouch || !("wakeLock" in navigator)) return;
    let disposed = false;
    let lock: WakeLockSentinel | null = null;

    const hold = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const held = await navigator.wakeLock.request("screen");
        if (disposed) void held.release();
        else lock = held;
      } catch {
        /* Low battery or an in-app browser: it just dims as usual. */
      }
    };

    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [active, isTouch]);

  const stop = () => {
    setPhoneConnected(false);
    onFlippedChange(false);
  };

  const label = failed
    ? t.failed
    : phoneConnected
      ? t.live
      : sessionId
        ? isTouch
          ? t.scanTouch
          : t.scan
        : t.connecting;

  return (
    <>
      <ProjectFlipCard
        {...card}
        project="aula"
        flipLabel={t.flip}
        closeLabel={t.close}
        title={
          <>
            <i className="aula-live" data-on={phoneConnected} aria-hidden="true" />
            {t.title}
          </>
        }
        cta={
          <span className="flip-cta" aria-hidden="true">
            <b>{t.cta}</b>
            <span className="flip-cta__cell aula-voice">
              <i />
              <i />
              <i />
              <i />
            </span>
          </span>
        }
      >
        <div className="aula-pairing" data-live={phoneConnected}>
          {failed ? (
            <button type="button" onClick={() => setFailed(false)}>
              {t.retry}
            </button>
          ) : sessionId ? (
            <QrCode value={`https://${RELAY}/m?s=${sessionId}`} label={t.qr} />
          ) : null}
        </div>
        <output aria-live="polite">{label}</output>
      </ProjectFlipCard>

      {phoneConnected
        ? createPortal(
            <aside className="live-caption" lang="es">
              <p aria-live="polite" data-idle={!caption}>
                {caption || t.idle}
              </p>
              <button type="button" aria-label={t.stop} onClick={stop}>
                ×
              </button>
            </aside>,
            document.body
          )
        : null}
    </>
  );
}
