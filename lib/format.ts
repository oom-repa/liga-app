const dateTime = new Intl.DateTimeFormat("cs-CZ", {
  timeZone: "Europe/Prague",
  weekday: "short",
  day: "numeric",
  month: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** „so 5. 12. 17:00“ v pražském čase. */
export function formatDateTime(date: Date) {
  return dateTime.format(date);
}

/** Datum ve tvaru YYYY-MM-DD v pražském čase (pro porovnání „dnes“). */
export function pragueDay(date: Date) {
  return date.toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });
}
