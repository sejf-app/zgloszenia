import { useState } from "react";

import { PAGE_SIZE } from "./api";
import { Filters } from "./components/Filters";
import { NewTicket } from "./components/NewTicket";
import { Pagination } from "./components/Pagination";
import { TicketDetails } from "./components/TicketDetails";
import { TicketList } from "./components/TicketList";
import type { Ticket } from "./types";
import { useTickets } from "./useTickets";

export function App() {
  const { query, setQuery, refresh, result, loading, error } = useTickets();
  // Otwarte okno: "new" to formularz dodawania, zgłoszenie to jego szczegóły, null to brak okna.
  const [opened, setOpened] = useState<Ticket | "new" | null>(null);
  const [message, setMessage] = useState("");

  function open(target: Ticket | "new") {
    setMessage("");
    setOpened(target);
  }

  /** Po udanym zapisie lub usunięciu: zamknij okno, powiedz co się stało, odśwież listę. */
  function finish(done: Ticket | "new", text: string) {
    // Dodawanie czeka na AI. Jeśli w tym czasie otwarto inne okno, zostaje ono otwarte.
    setOpened((current) => (current === done ? null : current));
    setMessage(text);
    refresh();
  }

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Zgłoszenia</h1>
        <button type="button" className="button button-primary" onClick={() => open("new")}>
          Nowe zgłoszenie
        </button>
      </header>

      {/* Element jest zawsze na stronie, żeby czytnik ekranu zauważył zmianę treści. */}
      <p role="status" className="text-green-800 empty:hidden">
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
          <p role="status" className="text-sm text-zinc-600">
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

      {opened === "new" && (
        <NewTicket onClose={() => setOpened(null)} onDone={(text) => finish("new", text)} />
      )}
      {opened !== null && opened !== "new" && (
        <TicketDetails
          ticket={opened}
          onClose={() => setOpened(null)}
          onDone={(text) => finish(opened, text)}
        />
      )}
    </main>
  );
}
