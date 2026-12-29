# Zgłoszenia

Mała aplikacja lokalna do rejestrowania zgłoszeń klientów. Na razie zawiera API
(FastAPI + PostgreSQL) ze 150 przykładowymi zgłoszeniami. Wszystkie dane są fikcyjne.

Aplikacja celowo nie ma logowania ani HTTPS: działa tylko na Twoim komputerze
i wystawia port wyłącznie na 127.0.0.1.

## Uruchomienie

Potrzebny jest tylko Docker.

```bash
docker compose up --build
```

- Dokumentacja i ręczne próbowanie API: http://localhost:8000/docs
- Lista zgłoszeń: http://localhost:8000/api/tickets

Przykładowe dane ładują się tylko wtedy, gdy tabela jest pusta. Powrót do stanu początkowego
(kasuje wszystkie zgłoszenia z lokalnej bazy):

```bash
docker compose down --volumes
```

Tabela powstaje przy starcie na podstawie modeli, bez migracji. Po zmianie kolumn w `models.py`
trzeba więc skasować bazę powyższym poleceniem.

## Testy

Testy działają na osobnej bazie PostgreSQL trzymanej w pamięci, nie dotykają danych aplikacji.

```bash
docker compose run --build --rm test
```

Kontrola stylu kodu:

```bash
docker compose run --build --rm --no-deps test ruff check .
```

Zatrzymanie bazy testowej:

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
backend/app/     kod API
backend/data/    przykładowe zgłoszenia
backend/tests/   testy
```
