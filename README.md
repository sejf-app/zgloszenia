# Zgłoszenia

Mała aplikacja lokalna do rejestrowania zgłoszeń klientów: strona (React), API (FastAPI)
i baza PostgreSQL ze 150 przykładowymi zgłoszeniami. Wszystkie dane są fikcyjne.
Kategorię i priorytet nowego zgłoszenia może dobrać model AI, jeśli podasz klucz do OpenRoutera.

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

## Klasyfikacja przez AI

Klucz jest opcjonalny. Bez niego wszystko działa, a kategorię i priorytet wybiera człowiek.

1. Załóż klucz na https://openrouter.ai/settings/keys.
2. Skopiuj plik z ustawieniami i wpisz klucz w `OPENROUTER_API_KEY`. Pliku `.env` nie ma
   w repozytorium.

   ```bash
   cp .env.example .env
   ```

3. Uruchom aplikację ponownie poleceniem `docker compose up --build`.

**Kiedy pytamy model.** Tylko przy dodawaniu zgłoszenia, w którym i kategoria, i priorytet są puste.
Edycja nigdy nie pyta modelu.

**Co wysyłamy.** Tytuł, opis i stałą instrukcję z `backend/app/classifier.py`. Imienia, nazwiska
i e-maila z formularza nie wysyłamy. Jeśli klient sam wpisze takie dane w tytule lub opisie, trafią
do modelu razem z tekstem. Zapytania idą tylko do dostawców, którzy według OpenRoutera nie zbierają
ich treści.

**Co przy awarii.** Zgłoszenie jest zapisywane w bazie, zanim zapytamy model. Gdy brakuje klucza,
model nie odpowie w 10 sekund, zwróci błąd albo wartość spoza listy, zgłoszenie zostaje bez kategorii
i priorytetu, a strona prosi o ręczny wybór. Rodzaj błędu, bez treści zgłoszenia, jest w logach:

```bash
docker compose logs api
```

Jeśli podczas czekania na model ktoś sam wpisze kategorię lub priorytet, jego wybór zostaje.

**Porównanie z etykietami człowieka.** Skrypt pyta prawdziwy model o 40 przykładowych zgłoszeń
i wypisuje zgodność z etykietami, pomyłki, czas i koszt. Inny model podasz w `-e`.

```bash
docker compose run --build --rm --no-deps -e OPENROUTER_MODEL=openai/gpt-6-luna api python -m app.evaluate
```

## Testy

Żaden test nie pyta prawdziwego modelu, także wtedy, gdy klucz jest w `.env`.

Testy API działają na osobnej bazie PostgreSQL trzymanej w pamięci, nie dotykają danych aplikacji.

```bash
docker compose run --build --rm test
```

Testy w przeglądarce (Playwright) mają własną kopię API i strony, bez klucza do modelu, ale używają
bazy aplikacji. Każdy test usuwa zgłoszenia, które dodał. Pierwsze uruchomienie pobiera duży obraz z przeglądarką.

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
