import { useEffect, useRef, useState } from "react";

import { ApiError, listTickets, PAGE_SIZE } from "./api";
import type { TicketPage, TicketQuery } from "./types";

const SEARCH_DELAY_MS = 300;

export const EMPTY_QUERY: TicketQuery = {
  search: "",
  category: "",
  status: "",
  priority: "",
  page: 1,
};

/** Trzyma filtry i stronę, a po każdej ich zmianie pobiera listę z API. */
export function useTickets() {
  const [query, setQuery] = useState(EMPTY_QUERY);
  const [result, setResult] = useState<TicketPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastSearch = useRef(query.search);

  useEffect(() => {
    const controller = new AbortController();
    // Czekamy tylko podczas pisania; zmiana listy wyboru lub strony działa od razu.
    const delay = query.search === lastSearch.current ? 0 : SEARCH_DELAY_MS;

    const timer = setTimeout(async () => {
      lastSearch.current = query.search;
      setLoading(true);
      setError(null);
      try {
        const page = await listTickets(query, controller.signal);
        if (page.items.length === 0 && page.total > 0) {
          // Strona zniknęła, np. po usunięciu jej ostatniego zgłoszenia: idziemy na ostatnią.
          setQuery({ ...query, page: Math.ceil(page.total / PAGE_SIZE) });
          return;
        }
        setResult(page);
      } catch (error) {
        // Przerwane żądanie to nie błąd: nowsze jest już w drodze.
        if (controller.signal.aborted) return;
        setError(error instanceof ApiError ? error.message : "Nieoczekiwany błąd.");
      }
      setLoading(false);
    }, delay);

    // React wywołuje to przed następnym uruchomieniem efektu, czyli po każdej zmianie query.
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  /** Nowy obiekt o tej samej treści wystarczy, żeby efekt pobrał listę jeszcze raz. */
  function refresh() {
    setQuery((current) => ({ ...current }));
  }

  // Po powrocie na tę kartę przeglądarki pokazujemy zgłoszenia, które przyszły w międzyczasie.
  useEffect(() => {
    function refreshWhenVisible() {
      if (document.visibilityState === "visible") refresh();
    }
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => document.removeEventListener("visibilitychange", refreshWhenVisible);
  }, []);

  return { query, setQuery, refresh, result, loading, error };
}
