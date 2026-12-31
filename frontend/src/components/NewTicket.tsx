import { createTicket } from "../api";
import type { Ticket, TicketInput } from "../types";
import { Dialog } from "./Dialog";
import { TicketForm } from "./TicketForm";

const EMPTY_TICKET: TicketInput = {
  title: "",
  description: "",
  customer_name: "",
  customer_email: "",
  category: null,
  priority: null,
  status: "nowe",
};

/** Komunikat po dodaniu. Kto wybrał etykiety, wiemy z pola classified_by w odpowiedzi API. */
function addedMessage({ id, category, priority, classified_by }: Ticket): string {
  const added = `Dodano zgłoszenie nr ${id}.`;
  if (classified_by === "ai") {
    return `${added} AI wybrało: kategoria ${category}, priorytet ${priority}.`;
  }
  if (classified_by === null) {
    return `${added} Nie udało się go sklasyfikować, wybierz kategorię i priorytet ręcznie.`;
  }
  return added;
}

interface Props {
  onClose: () => void;
  onDone: (message: string) => void;
}

export function NewTicket({ onClose, onDone }: Props) {
  async function save(values: TicketInput) {
    onDone(addedMessage(await createTicket(values)));
  }

  return (
    <Dialog title="Nowe zgłoszenie" onClose={onClose}>
      <TicketForm initial={EMPTY_TICKET} submitLabel="Dodaj zgłoszenie" isNew onSubmit={save} />
    </Dialog>
  );
}
