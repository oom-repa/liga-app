"use client";

import { useState } from "react";
import { sendFeedback } from "@/app/feedback-actions";
import { browserContext } from "@/components/feedback";
import { INTEREST_KEYS, type InterestContext } from "@/lib/interest";

/**
 * Nabídka s tlačítkem „Chci“ (fake door): funkce zatím nejsou, kliknutí s kontaktem jen uloží zájem
 * (tabulka feedback, lib/interest.ts) a organizátor ho vidí v administraci.
 */
export function InterestOffer({
  context,
  source,
  teamId,
  teamName,
  title,
  intro,
  features,
  buttonLabel = "Chci",
}: {
  context: InterestContext;
  source: string;
  teamId?: string;
  teamName?: string;
  title: string;
  intro: string;
  features?: string[];
  buttonLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState("");
  const [team, setTeam] = useState(teamName ?? "");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("sending");
    try {
      const result = await sendFeedback({
        kind: "idea",
        context,
        message: [`${title}: ${team || "bez názvu týmu"}`, note.trim()].filter(Boolean).join("\n\n"),
        who: contact.trim(),
        extra: { [INTEREST_KEYS.team]: team.trim(), ...(teamId ? { [INTEREST_KEYS.teamId]: teamId } : {}), [INTEREST_KEYS.source]: source },
        ...browserContext(),
      });
      if (!result.ok) throw new Error(result.error);
      setState("sent");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nepovedlo se odeslat, zkuste to prosím znovu.");
      setState("error");
    }
  }

  return (
    <section className="card grid gap-3 border-2 border-emerald-600" data-testid="interest-offer">
      <div>
        <h2 className="text-lg font-black">{title}</h2>
        <p className="text-sm text-slate-600">{intro}</p>
      </div>
      {features && (
        <ul className="list-disc pl-5 text-sm">
          {features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}
      {state === "sent" ? (
        <p className="rounded bg-emerald-50 p-3 font-semibold text-emerald-800">Díky! Zatím to připravujeme, ozveme se vám, až to bude hotové.</p>
      ) : !open ? (
        <button type="button" onClick={() => setOpen(true)} className="btn-primary py-2.5 text-base">
          {buttonLabel}
        </button>
      ) : (
        <form onSubmit={submit} className="grid gap-2">
          {!teamName && <input value={team} onChange={(e) => setTeam(e.target.value)} required placeholder="Název týmu nebo ligy" className="input" />}
          <input value={contact} onChange={(e) => setContact(e.target.value)} required placeholder="E-mail nebo telefon, ať se můžeme ozvat" className="input" />
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Co by se vám hodilo nejvíc? (nepovinné)" className="input" />
          {state === "error" && <p className="text-red-600">{error}</p>}
          <button disabled={state === "sending"} className="btn-primary py-2.5 text-base">
            {state === "sending" ? "Odesílám…" : "Odeslat zájem"}
          </button>
        </form>
      )}
    </section>
  );
}
