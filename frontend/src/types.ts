/** Kształt danych z API. Dozwolone wartości są takie same jak w backend/app/models.py. */

export const CATEGORIES = [
  "awaria",
  "pytanie",
  "płatności",
  "reklamacja",
  "propozycja",
  "inne",
] as const;
export const PRIORITIES = ["niski", "normalny", "wysoki"] as const;
export const STATUSES = ["nowe", "w toku", "zamknięte"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];

/** Pola, które może zmienić pracownik. */
export interface TicketInput {
  title: string;
  description: string;
  customer_name: string;
  customer_email: string;
  category: Category | null;
  priority: Priority | null;
  status: Status;
}

/** Pola, które wypełnia klient na stronie kontaktu. */
export type ContactInput = Pick<
  TicketInput,
  "title" | "description" | "customer_name" | "customer_email"
>;

/** Całe zgłoszenie: pola użytkownika i to, co dopisuje backend. */
export interface Ticket extends TicketInput {
  id: number;
  classified_by: "ai" | "człowiek" | null;
  created_at: string;
  updated_at: string;
}

export interface TicketPage {
  items: Ticket[];
  total: number;
}

/** Jak pokazać pole classified_by na stronie. */
export const CLASSIFIED_BY_LABELS = { ai: "AI", człowiek: "pracownik" } as const;

/** Co pokazać na liście. Pusty tekst oznacza brak filtra. */
export interface TicketQuery {
  search: string;
  category: Category | "brak" | "";
  status: Status | "";
  priority: Priority | "";
  page: number;
}

/** Komunikaty błędów przy polach formularza, np. { title: "To pole jest wymagane." } */
export type FieldErrors = Partial<Record<keyof TicketInput, string>>;
