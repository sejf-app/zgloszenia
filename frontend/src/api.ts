/** Wszystkie wywołania API i zamiana błędów na polskie komunikaty. */

import type {
  ContactInput,
  FieldErrors,
  Ticket,
  TicketInput,
  TicketPage,
  TicketQuery,
} from "./types";

export const PAGE_SIZE = 20;

/** Błąd z komunikatem dla użytkownika. fields wypełnia tylko odpowiedź 422. */
export class ApiError extends Error {
  fields: FieldErrors;

  constructor(message: string, fields: FieldErrors = {}) {
    super(message);
    this.fields = fields;
  }
}

/** Jeden błąd z odpowiedzi 422; loc to np. ["body", "title"]. */
interface ValidationProblem {
  type: string;
  loc: [string, keyof TicketInput];
  ctx?: { max_length?: number };
}

function translate({ type, loc, ctx }: ValidationProblem): string {
  if (type === "string_too_short") return "To pole jest wymagane.";
  if (type === "string_too_long") return `Tekst jest za długi, limit znaków: ${ctx?.max_length}.`;
  if (loc[1] === "customer_email") return "Podaj adres w formacie nazwa@example.com.";
  return "Nieprawidłowa wartość.";
}

async function toApiError(response: Response): Promise<ApiError> {
  if (response.status === 404) return new ApiError("Tego zgłoszenia już nie ma.");
  if (response.status !== 422) return new ApiError(`Błąd serwera (${response.status}).`);

  const { detail } = (await response.json()) as { detail: ValidationProblem[] };
  const fields: FieldErrors = {};
  for (const problem of detail) fields[problem.loc[1]] = translate(problem);
  return new ApiError("Popraw zaznaczone pola.", fields);
}

async function request(path: string, options?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`/api/tickets${path}`, options);
  } catch {
    // fetch rzuca wyjątek tylko wtedy, gdy odpowiedź w ogóle nie przyszła.
    throw new ApiError("Brak połączenia z serwerem.");
  }
  if (!response.ok) throw await toApiError(response);
  return response;
}

function sendJson(path: string, method: string, body: Partial<TicketInput>): Promise<Response> {
  return request(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function listTickets(query: TicketQuery, signal: AbortSignal): Promise<TicketPage> {
  const params = new URLSearchParams({
    limit: String(PAGE_SIZE),
    offset: String((query.page - 1) * PAGE_SIZE),
  });
  for (const name of ["search", "category", "status", "priority"] as const) {
    const value = query[name].trim();
    if (value) params.set(name, value);
  }
  const response = await request(`?${params}`, { signal });
  return response.json();
}

export async function createTicket(ticket: ContactInput): Promise<Ticket> {
  const response = await sendJson("", "POST", ticket);
  return response.json();
}

export async function updateTicket(id: number, changes: Partial<TicketInput>): Promise<void> {
  await sendJson(`/${id}`, "PATCH", changes);
}

export async function deleteTicket(id: number): Promise<void> {
  await request(`/${id}`, { method: "DELETE" });
}
