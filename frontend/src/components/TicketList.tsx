import type { ReactNode } from "react";

import { formatDate } from "../formatDate";
import type { Ticket } from "../types";
import { CategoryLabel, ClassifiedByLabel, PriorityMark, StatusMark } from "./marks";

const COLUMNS = ["Zgłoszenie", "Kategoria", "Kategorię nadał", "Priorytet", "Status", "Dodano"];

/** Komórka tabeli. Pusta znika na wąskim ekranie, a czytnik ekranu słyszy w niej „brak”. */
function Cell({ children }: { children: ReactNode }) {
  return (
    <td className={`whitespace-nowrap lg:px-4 lg:py-3.5 lg:align-top ${children ? "" : "max-lg:hidden"}`}>
      {children || <span className="sr-only">brak</span>}
    </td>
  );
}

interface Props {
  tickets: Ticket[];
  onOpen: (ticket: Ticket) => void;
}

/** Od szerokości lg zwykła tabela, poniżej każdy wiersz układa się w kartę. */
export function TicketList({ tickets, onOpen }: Props) {
  return (
    <table className="block w-full rounded-sm bg-white text-left lg:table">
      <thead className="hidden lg:table-header-group">
        <tr className="border-b-2 border-slate-900">
          {COLUMNS.map((column) => (
            <th key={column} scope="col" className="px-4 py-3 text-sm font-semibold">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="block divide-y divide-slate-200 lg:table-row-group">
        {tickets.map((ticket) => (
          <tr
            key={ticket.id}
            className={`relative flex flex-wrap items-center gap-x-5 gap-y-2 p-4 hover:bg-sky-50 lg:table-row ${
              ticket.status === "zamknięte" ? "text-slate-600" : "text-slate-900"
            }`}
          >
            <td className="w-full wrap-anywhere lg:w-1/2 lg:px-4 lg:py-3.5">
              {/* Przycisk rozciąga się na cały wiersz, więc można kliknąć w dowolne miejsce. */}
              <button
                type="button"
                className="cursor-pointer text-left text-lg leading-snug font-semibold after:absolute after:inset-0"
                onClick={() => onOpen(ticket)}
              >
                {ticket.title}
              </button>
              <p className="mt-0.5 line-clamp-1 text-slate-600">{ticket.description}</p>
              <p className="mt-1 text-sm text-slate-600">{ticket.customer_name}</p>
            </td>
            <Cell>
              <CategoryLabel ticket={ticket} />
            </Cell>
            <Cell>
              <ClassifiedByLabel ticket={ticket} />
            </Cell>
            <Cell>{ticket.priority && <PriorityMark priority={ticket.priority} />}</Cell>
            <Cell>
              <StatusMark status={ticket.status} />
            </Cell>
            <td className="w-full text-sm lg:w-auto text-slate-600 lg:px-4 lg:py-3.5 lg:align-top lg:leading-6 lg:whitespace-nowrap">
              {formatDate(ticket.created_at)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
