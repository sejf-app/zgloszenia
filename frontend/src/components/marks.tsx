import { type Category, CLASSIFIED_BY_LABELS, type Priority, type Status, type Ticket } from "../types";

/** Każda kategoria ma swój kolor, ale zawsze widać też jej nazwę. */
const CATEGORY_COLORS: Record<Category, string> = {
  awaria: "text-red-800",
  pytanie: "text-sky-800",
  płatności: "text-emerald-800",
  reklamacja: "text-amber-800",
  propozycja: "text-violet-800",
  inne: "text-slate-700",
};

/** Etykieta kategorii. Linia przerywana: nadało ją AI. Linia ciągła: nadał ją pracownik. */
export function CategoryLabel({ ticket }: { ticket: Ticket }) {
  if (!ticket.category) return <span className="text-slate-600">bez kategorii</span>;
  const border = ticket.classified_by === "ai" ? "border-dashed" : "border-solid";
  return (
    <span
      className={`inline-block rounded-sm border-[1.5px] lg:-my-1 border-current px-2 py-0.5 font-semibold ${border} ${CATEGORY_COLORS[ticket.category]}`}
    >
      {ticket.category}
    </span>
  );
}

/** Kto nadał kategorię: to samo, co mówi ramka, ale słowami. */
export function ClassifiedByLabel({ ticket }: { ticket: Ticket }) {
  if (!ticket.classified_by) return <span className="text-slate-600">jeszcze nikt</span>;
  return CLASSIFIED_BY_LABELS[ticket.classified_by];
}

const PRIORITY_LEVEL: Record<Priority, number> = { niski: 1, normalny: 2, wysoki: 3 };

/** Trzy słupki jak wskaźnik zasięgu: im pilniej, tym więcej wypełnionych. */
export function PriorityMark({ priority }: { priority: Priority }) {
  const urgent = priority === "wysoki";
  return (
    <span
      className={`inline-flex items-center gap-2 ${urgent ? "font-semibold text-red-800" : ""}`}
    >
      <svg viewBox="0 0 14 12" className="h-3 w-3.5 fill-current" aria-hidden="true">
        {[1, 2, 3].map((level) => (
          <rect
            key={level}
            x={(level - 1) * 5}
            y={12 - level * 4}
            width="4"
            height={level * 4}
            opacity={level <= PRIORITY_LEVEL[priority] ? 1 : 0.2}
          />
        ))}
      </svg>
      {priority}
    </span>
  );
}

/** Koło pełne: nowe, w połowie pełne: w toku, puste: zamknięte. */
export function StatusMark({ status }: { status: Status }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
        <circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        {status === "nowe" && <circle cx="6" cy="6" r="5" fill="currentColor" />}
        {status === "w toku" && <path d="M6 1a5 5 0 0 1 0 10z" fill="currentColor" />}
      </svg>
      {status}
    </span>
  );
}
