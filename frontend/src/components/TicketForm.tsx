import { type SubmitEvent, useState } from "react";

import { ApiError } from "../api";
import { CATEGORIES, type FieldErrors, PRIORITIES, STATUSES, type TicketInput } from "../types";
import { SelectField, TextField, toOptions } from "./fields";

interface Props {
  initial: TicketInput;
  submitLabel: string;
  /** Nowe zgłoszenie nie ma jeszcze statusu do zmiany, za to puste etykiety dobierze AI. */
  isNew?: boolean;
  onSubmit: (values: TicketInput) => Promise<void>;
}

/** Wspólny formularz dodawania i edycji. Dane sprawdza API, tu tylko pokazujemy jego błędy. */
export function TicketForm({ initial, submitLabel, isNew, onSubmit }: Props) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function change(field: Partial<TicketInput>) {
    setValues({ ...values, ...field });
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(null);
    try {
      await onSubmit(values);
    } catch (error) {
      // Zmieniamy tylko błędy, values zostają, więc wpisany tekst nie znika.
      if (error instanceof ApiError) setErrors(error.fields);
      setMessage(error instanceof ApiError ? error.message : "Nieoczekiwany błąd.");
    }
    setSaving(false);
  }

  return (
    // noValidate wyłącza dymki przeglądarki, które pokazują się w jej języku.
    <form noValidate className="space-y-4" onSubmit={handleSubmit}>
      <TextField
        label="Tytuł"
        name="title"
        value={values.title}
        error={errors.title}
        onChange={(title) => change({ title })}
      />
      <TextField
        label="Opis"
        name="description"
        multiline
        value={values.description}
        error={errors.description}
        onChange={(description) => change({ description })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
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
        <SelectField
          label="Kategoria (opcjonalnie)"
          name="category"
          value={values.category ?? ""}
          error={errors.category}
          options={[["", "brak"], ...toOptions(CATEGORIES)]}
          onChange={(category) => change({ category: category || null })}
        />
        <SelectField
          label="Priorytet (opcjonalnie)"
          name="priority"
          value={values.priority ?? ""}
          error={errors.priority}
          options={[["", "brak"], ...toOptions(PRIORITIES)]}
          onChange={(priority) => change({ priority: priority || null })}
        />
        {isNew ? (
          <p className="text-sm text-zinc-600 sm:col-span-2">Zostaw puste, a dobierze je AI</p>
        ) : (
          <SelectField
            label="Status"
            name="status"
            value={values.status}
            error={errors.status}
            options={toOptions(STATUSES)}
            onChange={(status) => change({ status })}
          />
        )}
      </div>
      {message && (
        <p role="alert" className="text-red-700">
          {message}
        </p>
      )}
      <button type="submit" className="button button-primary" disabled={saving}>
        {saving ? "Zapisywanie…" : submitLabel}
      </button>
    </form>
  );
}
