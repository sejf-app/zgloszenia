const formatter = new Intl.DateTimeFormat("pl-PL", { dateStyle: "medium", timeStyle: "short" });

/** Data z API po polsku, w strefie czasowej przeglądarki, np. „28 gru 2026, 20:14”. */
export function formatDate(value: string): string {
  return formatter.format(new Date(value));
}
