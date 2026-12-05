import { EVENT_LABELS, type EventType } from "@/lib/league";

const ICONS: Record<EventType, string> = { goal: "⚽", own_goal: "⚽ (vlastní)", penalty_goal: "⚽ (PK)", yellow: "🟨", red: "🟥" };

type Event = { id: string; minute: number; type: EventType; teamId: string; player: { name: string; number: number | null } | null };

/** Průběh zápasu: domácí vlevo, hosté vpravo. */
export function EventList({ events, homeTeamId, action }: { events: Event[]; homeTeamId: string; action?: (e: Event) => React.ReactNode }) {
  if (events.length === 0) return <p className="text-sm text-slate-500">Zatím bez událostí.</p>;
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {events.map((e) => {
        const text = (
          <span title={EVENT_LABELS[e.type]}>
            {ICONS[e.type]} {e.player ? `${e.player.number ?? ""} ${e.player.name}` : "neznámý hráč"}
          </span>
        );
        return (
          <li key={e.id} className="grid grid-cols-[1fr_3rem_1fr_auto] items-center gap-2 py-1.5">
            <span className="text-right">{e.teamId === homeTeamId && text}</span>
            <span className="text-center font-mono text-slate-500">{e.minute}&apos;</span>
            <span>{e.teamId !== homeTeamId && text}</span>
            {action?.(e)}
          </li>
        );
      })}
    </ul>
  );
}
