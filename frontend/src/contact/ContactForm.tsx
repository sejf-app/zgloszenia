import { type SubmitEvent, useState } from "react";

import { ApiError, createTicket } from "../api";
import { TextField } from "../components/fields";
import type { ContactInput, FieldErrors } from "../types";

const EMPTY: ContactInput = { title: "", description: "", customer_name: "", customer_email: "" };

/** Klient podaje tylko cztery pola. Kategorię i priorytet nada AI albo pracownik. */
export function ContactForm({ onSent }: { onSent: (id: number) => void }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  function change(field: Partial<ContactInput>) {
    setValues({ ...values, ...field });
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setErrors({});
    setMessage(null);
    try {
      const ticket = await createTicket(values);
      onSent(ticket.id);
    } catch (error) {
      // Zmieniamy tylko błędy, values zostają, więc wpisany tekst nie znika.
      if (error instanceof ApiError) setErrors(error.fields);
      setMessage(error instanceof ApiError ? error.message : "Nieoczekiwany błąd.");
      setSending(false);
    }
  }

  return (
    // noValidate wyłącza dymki przeglądarki, które pokazują się w jej języku.
    <form noValidate className="space-y-6" onSubmit={handleSubmit}>
      <TextField
        label="Czego dotyczy zgłoszenie?"
        name="title"
        value={values.title}
        error={errors.title}
        onChange={(title) => change({ title })}
      />
      <TextField
        label="Opisz, co się stało"
        name="description"
        multiline
        value={values.description}
        error={errors.description}
        onChange={(description) => change({ description })}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          label="Imię i nazwisko"
          name="customer_name"
          value={values.customer_name}
          error={errors.customer_name}
          onChange={(customer_name) => change({ customer_name })}
        />
        <TextField
          label="E-mail"
          name="customer_email"
          type="email"
          value={values.customer_email}
          error={errors.customer_email}
          onChange={(customer_email) => change({ customer_email })}
        />
      </div>
      <p className="text-sm text-slate-600">
        Temat i opis przeczyta też AI, żeby przekazać sprawę dalej. Nie wpisuj w nich haseł ani numeru
        karty.
      </p>
      {message && (
        <p role="alert" className="font-semibold text-red-700">
          {message}
        </p>
      )}
      <button type="submit" className="button button-shop w-full sm:w-auto" disabled={sending}>
        {sending ? "Wysyłanie…" : "Wyślij zgłoszenie"}
      </button>
    </form>
  );
}
