# Zgłoszenia

Mała aplikacja lokalna do rejestrowania zgłoszeń klientów: strona (React), API (FastAPI)
i baza PostgreSQL ze 150 przykładowymi zgłoszeniami. Wszystkie dane są fikcyjne.

Aplikacja celowo nie ma logowania ani HTTPS: działa tylko na Twoim komputerze
i wystawia porty wyłącznie na 127.0.0.1.

## Uruchomienie

Potrzebny jest tylko Docker.

```bash
docker compose up --build
```

- Strona: http://localhost:8080
- Dokumentacja i ręczne próbowanie API: http://localhost:8000/docs

Przykładowe dane ładują się tylko wtedy, gdy tabela jest pusta. Powrót do stanu początkowego
(kasuje wszystkie zgłoszenia z lokalnej bazy):

```bash
docker compose down --volumes
```

Tabela powstaje przy starcie na podstawie modeli, bez migracji. Po zmianie kolumn w `models.py`
trzeba więc skasować bazę powyższym poleceniem.

## Testy

Testy API działają na osobnej bazie PostgreSQL trzymanej w pamięci, nie dotykają danych aplikacji.

```bash
docker compose run --build --rm test
```

Testy w przeglądarce (Playwright) działają na uruchomionej aplikacji i jej bazie. Każdy test
usuwa zgłoszenia, które dodał. Pierwsze uruchomienie pobiera duży obraz z przeglądarką.

```bash
docker compose run --build --rm e2e
```

Kontrola stylu i typów:

```bash
docker compose run --build --rm --no-deps test ruff check .
```

```bash
docker compose run --build --rm --no-deps e2e npm run lint
```

```bash
docker compose run --build --rm --no-deps e2e npm run typecheck
```

Zatrzymanie wszystkiego razem z bazą testową:

```bash
docker compose --profile test down
```

## API

| Metoda | Adres | Działanie |
| --- | --- | --- |
| GET | `/api/tickets` | lista z filtrami i stronicowaniem |
| GET | `/api/tickets/{id}` | jedno zgłoszenie |
| POST | `/api/tickets` | dodanie |
| PATCH | `/api/tickets/{id}` | zmiana wybranych pól |
| DELETE | `/api/tickets/{id}` | usunięcie |

Parametry listy: `search`, `category`, `status`, `priority`, `limit` (domyślnie 20, najwyżej 100)
i `offset`. `category=brak` zwraca zgłoszenia bez kategorii.

## Struktura

```
backend/app/      kod API
backend/data/     przykładowe zgłoszenia
backend/tests/    testy API
frontend/src/     kod strony
frontend/tests/   testy w przeglądarce
```
