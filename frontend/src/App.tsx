import { useState } from "react";

import { PAGE_SIZE } from "./api";
import { Filters } from "./components/Filters";
import { Pagination } from "./components/Pagination";
import { TicketDetails } from "./components/TicketDetails";
import { TicketList } from "./components/TicketList";
import type { Ticket } from "./types";
import { useTickets } from "./useTickets";

/** Skrzynka firmy. Nowe zgłoszenia przychodzą ze strony dla klientów, /kontakt. */
export function App() {
  const { query, setQuery, refresh, result, loading, error } = useTickets();
  const [opened, setOpened] = useState<Ticket | null>(null);
  const [message, setMessage] = useState("");

  function open(ticket: Ticket) {
    setMessage("");
    setOpened(ticket);
  }

  /** Po udanym zapisie lub usunięciu: zamknij okno, powiedz co się stało, odśwież listę. */
  function finish(text: string) {
    setOpened(null);
    setMessage(text);
    refresh();
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Skrzynka zgłoszeń</h1>
        <a href="/kontakt" target="_blank" className="font-semibold underline underline-offset-4">
          Strona dla klientów
        </a>
      </header>

      {/* Element jest zawsze na stronie, żeby czytnik ekranu zauważył zmianę treści. */}
      <p
        role="status"
        className="rounded-sm bg-slate-900 px-4 py-3 font-semibold text-white empty:hidden"
      >
        {message}
      </p>

      <Filters query={query} onChange={setQuery} />

      {error ? (
        <div role="alert" className="space-y-3 py-8 text-center">
          <p>Nie udało się pobrać zgłoszeń. {error}</p>
          <button type="button" className="button" onClick={refresh}>
            Spróbuj ponownie
          </button>
        </div>
      ) : (
        <>
          <p role="status" className="text-slate-600">
            {loading || !result ? "Ładowanie zgłoszeń…" : `Liczba wyników: ${result.total}`}
          </p>
          {result && result.total === 0 && !loading && (
            <p className="py-8 text-center">Brak zgłoszeń pasujących do filtrów.</p>
          )}
          {result && result.total > 0 && (
            // Podczas pobierania stara lista zostaje przygaszona, dzięki temu strona nie skacze.
            <div aria-busy={loading} className="space-y-4 aria-busy:opacity-50">
              <TicketList tickets={result.items} onOpen={open} />
              <Pagination
                page={query.page}
                pageCount={Math.ceil(result.total / PAGE_SIZE)}
                onChange={(page) => setQuery({ ...query, page })}
              />
            </div>
          )}
        </>
      )}

      {opened && (
        <TicketDetails ticket={opened} onClose={() => setOpened(null)} onDone={finish} />
      )}
    </main>
  );
}
