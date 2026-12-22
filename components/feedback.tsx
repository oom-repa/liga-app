"use client";

import { useEffect, useRef, useState } from "react";
import { sendFeedback, type FeedbackInput } from "@/app/feedback-actions";
import { FEEDBACK_KINDS } from "@/lib/feedback-format";

/*
 * Zpětná vazba: plovoucí tlačítko na každé stránce (i pro nepřihlášené), otázka ve správnou chvíli
 * (FeedbackQuestion) a odkaz „chyba ve výsledku“ (ReportResultLink). Samo se přikládá: adresa stránky,
 * prohlížeč, velikost okna a poslední chyba z konzole; účet, role a verzi doplní server.
 */

type PanelKind = keyof typeof FEEDBACK_KINDS;
type OpenDetail = { kind?: PanelKind; context?: string; matchId?: string; title?: string; placeholder?: string };

const OPEN_EVENT = "feedback:open";
const WHO_KEY = "feedback:who";
let lastError = "";

/** Otevře panel zpětné vazby s předvyplněním (např. z odkazu „chyba ve výsledku“). */
export function openFeedback(detail: OpenDetail = {}) {
  window.dispatchEvent(new CustomEvent<OpenDetail>(OPEN_EVENT, { detail }));
}

export function browserContext(): Pick<FeedbackInput, "pageUrl" | "userAgent" | "viewport" | "lastError"> {
  return { pageUrl: location.href, userAgent: navigator.userAgent, viewport: `${window.innerWidth}×${window.innerHeight}`, lastError };
}

/** Sledování poslední chyby z konzole a uložení `?od=jmeno` do cookie. Volá se jednou v layoutu. */
function useFeedbackSetup() {
  useEffect(() => {
    const od = new URLSearchParams(location.search).get("od");
    if (od) document.cookie = `od=${encodeURIComponent(od.trim().slice(0, 60))}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;

    const onError = (e: ErrorEvent) => (lastError = String(e.error?.stack ?? e.message));
    const onRejection = (e: PromiseRejectionEvent) => (lastError = String(e.reason?.stack ?? e.reason));
    const original = console.error;
    console.error = (...args: unknown[]) => {
      lastError = args.map((a) => (a instanceof Error ? (a.stack ?? a.message) : String(a))).join(" ");
      original(...args);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      console.error = original;
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
}

/* ---------- Diktování (Web Speech API, kde ho prohlížeč umí) ---------- */

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>; resultIndex: number }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function speechRecognition(): (new () => Recognition) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function DictateButton({ onText }: { onText: (text: string) => void }) {
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);

  function toggle() {
    if (listening) return rec.current?.stop();
    const Ctor = speechRecognition();
    if (!Ctor) return alert("Diktování tenhle prohlížeč neumí. Zkuste diktování z klávesnice telefonu.");
    const r = new Ctor();
    r.lang = "cs-CZ";
    r.interimResults = false;
    r.continuous = true;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onText(e.results[i][0].transcript);
    };
    r.onend = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  }

  return (
    <button type="button" onClick={toggle} className={`btn ${listening ? "border-red-500 text-red-700" : ""}`} aria-pressed={listening}>
      {listening ? "■ Zastavit" : "🎤 Diktovat"}
    </button>
  );
}

/* ---------- Tlačítko a panel ---------- */

export function FeedbackWidget() {
  useFeedbackSetup();
  const [open, setOpen] = useState<OpenDetail | null>(null);
  const [kind, setKind] = useState<PanelKind>("bug");
  const [message, setMessage] = useState("");
  const [who, setWho] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    const onOpen = (e: Event) => show((e as CustomEvent<OpenDetail>).detail);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  function show(detail: OpenDetail = {}) {
    setOpen(detail);
    setKind(detail.kind ?? "bug");
    setWho(localStorage.getItem(WHO_KEY) ?? "");
    setState("idle");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!open || !message.trim()) return;
    setState("sending");
    localStorage.setItem(WHO_KEY, who);
    try {
      const result = await sendFeedback({ kind, context: open.context ?? "panel", message, who, matchId: open.matchId, ...browserContext() });
      if (!result.ok) throw new Error(result.error);
      setMessage("");
      setState("sent");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Odeslání se nepovedlo, zkuste to znovu.");
      setState("error");
    }
  }

  return (
    <>
      <button
        onClick={() => show()}
        className="fixed right-3 bottom-3 z-40 rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-semibold shadow-md"
      >
        💬 Zpětná vazba
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/30 sm:items-center" onClick={() => setOpen(null)}>
          <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="card m-2 grid w-full max-w-md gap-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">{open.title ?? "Zpětná vazba"}</h2>
              <button type="button" onClick={() => setOpen(null)} aria-label="Zavřít" className="px-2 text-xl">
                ✕
              </button>
            </div>
            {state === "sent" ? (
              <p className="rounded bg-green-50 p-3 text-green-800">Děkujeme, odesláno.</p>
            ) : (
              <>
                <div className="flex gap-2">
                  {(Object.keys(FEEDBACK_KINDS) as PanelKind[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setKind(k)}
                      className={kind === k ? "btn-primary" : "btn"}
                      aria-pressed={kind === k}
                    >
                      {FEEDBACK_KINDS[k]}
                    </button>
                  ))}
                </div>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={4}
                  className="input"
                  placeholder={open.placeholder ?? "Co nefunguje, co chybí, co vás napadlo…"}
                />
                <div className="flex items-center gap-2">
                  <DictateButton onText={(t) => setMessage((m) => (m ? `${m} ${t}` : t))} />
                  <span className="text-xs text-slate-500">Přiloží se adresa stránky, prohlížeč a účet.</span>
                </div>
                <input value={who} onChange={(e) => setWho(e.target.value)} className="input" placeholder="Kdo jste? (nepovinné, např. jméno nebo tým)" />
                {state === "error" && <p className="text-sm text-red-700">{error}</p>}
                <button className="btn-primary py-2" disabled={state === "sending"}>
                  {state === "sending" ? "Odesílám…" : "Odeslat"}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </>
  );
}

/** Odkaz „chyba ve výsledku“ na veřejné stránce zápasu – jde organizátorovi i do zpětné vazby. */
export function ReportResultLink({ matchId }: { matchId: string }) {
  return (
    <button
      onClick={() =>
        openFeedback({
          kind: "bug",
          context: "chyba_vysledku",
          matchId,
          title: "Chyba ve výsledku",
          placeholder: "Co je ve výsledku nebo průběhu špatně? (např. gól dal jiný hráč, chybí karta)",
        })
      }
      className="text-sm text-slate-500 underline"
    >
      Chyba ve výsledku?
    </button>
  );
}

/**
 * Jedna otázka ve správnou chvíli: palec nahoru / dolů a nepovinná věta.
 * Ukáže se nejvýš jednou za návštěvu (sessionStorage) a jde zavřít.
 */
export function FeedbackQuestion({
  id,
  question,
  context,
  matchId,
  extra,
  placeholder = "Chcete něco dodat? (nepovinné)",
}: {
  id: string;
  question: string;
  context: string;
  matchId?: string;
  extra?: Record<string, unknown>;
  placeholder?: string;
}) {
  const key = `feedback-q:${id}`;
  const [visible, setVisible] = useState(false);
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");

  useEffect(() => {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage je dostupné až v prohlížeči
    setVisible(true);
  }, [key]);

  if (!visible) return null;

  async function submit() {
    if (!rating) return;
    setState("sending");
    await sendFeedback({
      kind: "rating",
      context,
      rating,
      message,
      matchId,
      extra,
      who: localStorage.getItem(WHO_KEY) ?? "",
      ...browserContext(),
    }).catch(() => {});
    setState("sent");
  }

  return (
    <div className="relative rounded-xl border-2 border-slate-900 bg-amber-50 p-4 text-left" data-testid="feedback-question">
      <button onClick={() => setVisible(false)} aria-label="Zavřít" className="absolute top-2 right-3 text-xl">
        ✕
      </button>
      {state === "sent" ? (
        <p className="font-semibold text-green-800">Děkujeme!</p>
      ) : (
        <div className="grid gap-3">
          <p className="pr-6 text-lg font-bold">{question}</p>
          <div className="flex gap-3">
            {(["up", "down"] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRating(r)}
                aria-pressed={rating === r}
                aria-label={r === "up" ? "Palec nahoru" : "Palec dolů"}
                className={`flex-1 rounded-xl border-2 py-3 text-3xl ${rating === r ? "border-slate-900 bg-white" : "border-slate-300"}`}
              >
                {r === "up" ? "👍" : "👎"}
              </button>
            ))}
          </div>
          {rating && (
            <>
              <div className="flex gap-2">
                <input value={message} onChange={(e) => setMessage(e.target.value)} className="input" placeholder={placeholder} />
                <DictateButton onText={(t) => setMessage((m) => (m ? `${m} ${t}` : t))} />
              </div>
              <button onClick={submit} disabled={state === "sending"} className="btn-primary py-2">
                {state === "sending" ? "Odesílám…" : "Odeslat"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
