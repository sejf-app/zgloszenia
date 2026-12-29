import { createTicket } from "../api";
import type { TicketInput } from "../types";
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

interface Props {
  onClose: () => void;
  onDone: (message: string) => void;
}

export function NewTicket({ onClose, onDone }: Props) {
  async function save(values: TicketInput) {
    const ticket = await createTicket(values);
    onDone(`Dodano zgłoszenie nr ${ticket.id}.`);
  }

  return (
    <Dialog title="Nowe zgłoszenie" onClose={onClose}>
      <TicketForm initial={EMPTY_TICKET} submitLabel="Dodaj zgłoszenie" onSubmit={save} />
    </Dialog>
  );
}
