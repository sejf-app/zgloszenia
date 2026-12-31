import { useState } from "react";

import { ApiError, deleteTicket, updateTicket } from "../api";
import { formatDate } from "../formatDate";
import { CLASSIFIED_BY_LABELS, type Ticket, type TicketInput } from "../types";
import { Dialog } from "./Dialog";
import { TicketForm } from "./TicketForm";

/** Tylko te pola, których wartość różni się od zapisanej. */
function changedFields(ticket: Ticket, values: TicketInput): Partial<TicketInput> {
  const names = Object.keys(values) as (keyof TicketInput)[];
  return Object.fromEntries(
    names.filter((name) => values[name] !== ticket[name]).map((name) => [name, values[name]]),
  );
}

interface Props {
  ticket: Ticket;
  onClose: () => void;
  onDone: (message: string) => void;
}

export function TicketDetails({ ticket, onClose, onDone }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const initial: TicketInput = {
    title: ticket.title,
    description: ticket.description,
    customer_name: ticket.customer_name,
    customer_email: ticket.customer_email,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
  };

  async function save(values: TicketInput) {
    const changes = changedFields(ticket, values);
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    await updateTicket(ticket.id, changes);
    onDone(`Zapisano zgłoszenie nr ${ticket.id}.`);
  }

  async function remove() {
    try {
      await deleteTicket(ticket.id);
      onDone(`Usunięto zgłoszenie nr ${ticket.id}.`);
    } catch (error) {
      setDeleteError(error instanceof ApiError ? error.message : "Nieoczekiwany błąd.");
    }
  }

  return (
    <Dialog title={`Zgłoszenie nr ${ticket.id}`} onClose={onClose}>
      <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-zinc-600">Dodano</dt>
        <dd>{formatDate(ticket.created_at)}</dd>
        <dt className="text-zinc-600">Ostatnia zmiana</dt>
        <dd>{formatDate(ticket.updated_at)}</dd>
        <dt className="text-zinc-600">Sklasyfikował</dt>
        <dd>{ticket.classified_by ? CLASSIFIED_BY_LABELS[ticket.classified_by] : "brak"}</dd>
      </dl>

      <TicketForm initial={initial} submitLabel="Zapisz zmiany" onSubmit={save} />

      <div className="mt-6 border-t border-zinc-300 pt-4">
        {confirming ? (
          <div className="flex flex-wrap items-center gap-3">
            <p>Usunąć to zgłoszenie? Tego nie da się cofnąć.</p>
            <button type="button" className="button button-danger" onClick={remove}>
              Tak, usuń
            </button>
            {/* Fokus na bezpiecznej odpowiedzi: przypadkowy Enter niczego nie usunie. */}
            <button type="button" className="button" autoFocus onClick={() => setConfirming(false)}>
              Nie usuwaj
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="button button-danger"
            onClick={() => setConfirming(true)}
          >
            Usuń zgłoszenie
          </button>
        )}
        {deleteError && (
          <p role="alert" className="mt-2 text-red-700">
            {deleteError}
          </p>
        )}
      </div>
    </Dialog>
  );
}
