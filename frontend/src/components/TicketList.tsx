import type { ReactNode } from "react";

import { formatDate } from "../formatDate";
import { CLASSIFIED_BY_LABELS, type Ticket } from "../types";

const COLUMNS = ["Tytuł", "Klient", "Kategoria", "Priorytet", "Status", "Sklasyfikował", "Data"];

/** Komórka tabeli. Na wąskim ekranie nagłówki kolumn znikają, więc pokazuje własną etykietę. */
function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <td className="lg:px-3 lg:py-3">
      <span className="text-zinc-600 lg:hidden">{label}: </span>
      {children ?? <span className="text-zinc-600">brak</span>}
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
    <table className="block w-full text-left text-sm lg:table">
      <thead className="hidden border-b border-zinc-300 lg:table-header-group">
        <tr>
          {COLUMNS.map((column) => (
            <th key={column} scope="col" className="px-3 py-2 font-medium text-zinc-600">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="block divide-y divide-zinc-200 lg:table-row-group">
        {tickets.map((ticket) => (
          <tr key={ticket.id} className="grid grid-cols-2 gap-x-4 gap-y-1 py-3 lg:table-row">
            <td className="col-span-2 wrap-anywhere lg:px-3 lg:py-3">
              <button
                type="button"
                className="cursor-pointer text-left text-base font-medium text-blue-800 underline underline-offset-2 lg:text-sm"
                onClick={() => onOpen(ticket)}
              >
                {ticket.title}
              </button>
            </td>
            <td className="col-span-2 wrap-anywhere lg:px-3 lg:py-3">{ticket.customer_name}</td>
            <Cell label="Kategoria">{ticket.category}</Cell>
            <Cell label="Priorytet">{ticket.priority}</Cell>
            <Cell label="Status">{ticket.status}</Cell>
            <Cell label="Sklasyfikował">
              {ticket.classified_by && CLASSIFIED_BY_LABELS[ticket.classified_by]}
            </Cell>
            <td className="col-span-2 text-zinc-600 lg:px-3 lg:py-3 lg:whitespace-nowrap">
              {formatDate(ticket.created_at)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
