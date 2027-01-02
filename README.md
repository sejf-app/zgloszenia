# Zgłoszenia

Mała aplikacja lokalna do obsługi zgłoszeń klientów: dwie strony (React), API (FastAPI)
i baza PostgreSQL ze 150 przykładowymi zgłoszeniami. Sklep Kredens i wszystkie dane są zmyślone.
Kategorię i priorytet nowego zgłoszenia może dobrać model AI. Projekt powstał z pomocą Claude Code.

**Strona dla klientów**, http://localhost:8080/kontakt. Klient wysyła formularz i dostaje numer
zgłoszenia.

![Formularz kontaktowy sklepu Kredens](docs/kontakt.png)

**Skrzynka firmy**, http://localhost:8080. Pracownik przegląda, filtruje, zmienia i usuwa zgłoszenia.
Nowe przychodzą tylko z formularza albo przez API.

![Skrzynka zgłoszeń z filtrami](docs/lista.png)

Ramka wokół kategorii mówi, kto ją nadał: przerywana to AI, ciągła to pracownik. Gdy pracownik zmieni
kategorię lub priorytet, ramka robi się ciągła. To samo jest słowami w kolumnie „Kategorię nadał”:
„AI”, „pracownik” albo „jeszcze nikt”, gdy etykiet nie ma. W API i bazie pracownik to `człowiek`.

Skąd są etykiety w przykładowych danych:

- 40 zgłoszeń z `classified_by` równym `ai` ma prawdziwe odpowiedzi modelu `openai/gpt-6-luna`.
  Pobrała je funkcja `classify`, ta sama, której używa aplikacja, i nikt ich nie poprawiał.
- 110 zgłoszeń z `classified_by` równym `człowiek` ma etykiety, które napisała AI jako przykład pracy
  człowieka.

## Uruchomienie

Potrzebny jest tylko Docker.

```bash
docker compose up --build
```

- Strona dla klientów: http://localhost:8080/kontakt
- Skrzynka firmy: http://localhost:8080
- Dokumentacja i ręczne próbowanie API: http://localhost:8000/docs

Przykładowe dane ładują się tylko do pustej tabeli. Powrót do stanu początkowego (kasuje wszystkie
zgłoszenia z lokalnej bazy):

```bash
docker compose down --volumes
```

## Klasyfikacja przez AI

Klucz jest opcjonalny. Bez niego wszystko działa, a kategorię i priorytet wybiera pracownik
w skrzynce.

1. Załóż klucz na https://openrouter.ai/settings/keys.
2. Skopiuj plik z ustawieniami i wpisz klucz w `OPENROUTER_API_KEY`:

   ```bash
   cp .env.example .env
   ```

3. Uruchom aplikację ponownie poleceniem `docker compose up --build`.

**Kiedy pytamy model.** Tylko przy dodawaniu zgłoszenia, gdy i kategoria, i priorytet są puste.
Formularz dla klientów nie ma tych pól, więc pytamy przy każdym zgłoszeniu z tej strony.

**Kilka spraw albo nic nie pasuje.** Gdy zgłoszenie dotyczy kilku spraw, model ma wybrać
pilniejszą. Kategorię „inne” ma wybrać tylko wtedy, gdy żadna inna nie pasuje albo nie wiadomo,
o co chodzi.

**Co wysyłamy.** Tytuł, opis i stałą instrukcję z `backend/app/classifier.py`. Imienia, nazwiska
i e-maila z formularza nie wysyłamy, ale jeśli klient wpisze takie dane w tytule lub opisie, trafią
do modelu razem z tekstem. Zapytania idą tylko do dostawców, którzy według OpenRoutera nie zbierają
ich treści.

**Co przy awarii.** Gdy brakuje klucza, model nie odpowie w 10 sekund, zwróci błąd albo wartość spoza
listy, zgłoszenie zostaje zapisane bez etykiet. Klient i tak dostaje numer, a w skrzynce widać
„bez kategorii” i pracownik wybiera etykiety sam. Rodzaj błędu, bez treści zgłoszenia, pokazuje
`docker compose logs api`.

### Porównanie modeli

Każdy model dwa razy dostał te same 40 zgłoszeń, po 8 z każdej kategorii oprócz „inne”, której w tej
czterdziestce nie ma (styczeń 2027).

| | openai/gpt-6-luna (domyślny) | anthropic/claude-haiku-5.5 |
| --- | --- | --- |
| Zgodność kategorii | 37 i 36 z 40 | 37 i 37 z 40 |
| Zgodność priorytetu | 29 i 29 z 40 | 29 i 30 z 40 |
| Średni czas | 1,0 i 1,2 s | 1,0 i 0,9 s |
| Koszt 40 zgłoszeń | 0,0030 i 0,0031 USD | 0,0050 i 0,0050 USD |

To zgodność z etykietami wzorcowymi, a nie trafność. Etykiety tych 40 zgłoszeń napisała AI jako
przykład pracy człowieka, choć w danych mają `classified_by` równe `człowiek`. Zgłoszeń
z `classified_by` równym `ai` porównanie nie używa. Instrukcja dla modelu powstała po obejrzeniu
części danych, więc wyniki mogą być zawyżone.

Powtórzenie pomiaru pyta prawdziwy model i wymaga klucza:

```bash
docker compose run --build --rm --no-deps -e OPENROUTER_MODEL=openai/gpt-6-luna api python -m app.evaluate
```

## API

| Metoda | Adres | Działanie |
| --- | --- | --- |
| GET | `/api/tickets` | lista z filtrami i stronicowaniem |
| GET | `/api/tickets/{id}` | jedno zgłoszenie |
| POST | `/api/tickets` | dodanie |
| PATCH | `/api/tickets/{id}` | zmiana wybranych pól |
| DELETE | `/api/tickets/{id}` | usunięcie |

Dwa najważniejsze są opisane niżej, wszystkie w `/docs`. Odpowiedzi w przykładach są prawdziwe,
dodane zostały tylko odstępy.

### GET /api/tickets

Zwraca zgłoszenia od najnowszych. Wszystkie parametry są opcjonalne i można je łączyć.

| Parametr | Wartość |
| --- | --- |
| `search` | tekst szukany w tytule i opisie, wielkość liter nie ma znaczenia |
| `category` | `awaria`, `pytanie`, `płatności`, `reklamacja`, `propozycja`, `inne` albo `brak` (bez kategorii) |
| `status` | `nowe`, `w toku`, `zamknięte` |
| `priority` | `niski`, `normalny`, `wysoki` |
| `limit` | ile zwrócić, od 1 do 100, domyślnie 20 |
| `offset` | ile pominąć, domyślnie 0 |

```bash
curl "http://localhost:8000/api/tickets?category=awaria&search=bateria&limit=1"
```

```json
{
  "items": [
    {
      "id": 53,
      "title": "Bateria roweru elektrycznego mocno się nagrzewa",
      "description": "Podczas ładowania obudowa robi się tak gorąca, że nie da się jej dotknąć. Przerwałem ładowanie i wyniosłem baterię na balkon. Proszę o szybką odpowiedź, co z nią zrobić.",
      "customer_name": "Hubert Sikora",
      "customer_email": "hubertsik83@example.com",
      "category": "awaria",
      "priority": "wysoki",
      "status": "zamknięte",
      "classified_by": "człowiek",
      "created_at": "2026-11-06T08:16:22Z",
      "updated_at": "2026-11-10T07:37:51Z"
    }
  ],
  "total": 1
}
```

`total` to liczba wszystkich pasujących zgłoszeń, także tych spoza zwróconej strony.

| Kod | Znaczenie |
| --- | --- |
| 200 | lista, także pusta |
| 422 | zły parametr, np. nieznana kategoria albo `limit` większy niż 100 |

### POST /api/tickets

| Pole | Wymagane | Wartość |
| --- | --- | --- |
| `title` | tak | 1–200 znaków |
| `description` | tak | 1–5000 znaków |
| `customer_name` | tak | 1–200 znaków |
| `customer_email` | tak | adres e-mail, do 254 znaków |
| `category`, `priority` | nie | jak w filtrach; gdy oba są puste, dobiera je AI |
| `status` | nie | domyślnie `nowe` |

```bash
curl http://localhost:8000/api/tickets \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Czajnik nie wyłącza się po zagotowaniu",
    "description": "Woda wrze, a czajnik grzeje dalej. Muszę wyciągać wtyczkę.",
    "customer_name": "Anna Testowa",
    "customer_email": "anna.testowa@example.com"
  }'
```

```json
{
  "id": 151,
  "title": "Czajnik nie wyłącza się po zagotowaniu",
  "description": "Woda wrze, a czajnik grzeje dalej. Muszę wyciągać wtyczkę.",
  "customer_name": "Anna Testowa",
  "customer_email": "anna.testowa@example.com",
  "category": "awaria",
  "priority": "wysoki",
  "status": "nowe",
  "classified_by": "ai",
  "created_at": "2026-12-31T01:31:08.737501Z",
  "updated_at": "2026-12-31T01:31:11.812871Z"
}
```

Bez klucza `category`, `priority` i `classified_by` mają wartość `null`.

| Kod | Znaczenie |
| --- | --- |
| 201 | zgłoszenie zapisane, także wtedy, gdy AI zawiodło |
| 404 | ktoś usunął zgłoszenie, zanim model odpowiedział |
| 422 | złe dane; `detail` wymienia pola z błędami |
| 500 | tylko przy uszkodzonym Unicode, patrz [Znane ograniczenia](#znane-ograniczenia) |

## Decyzje

- **Filtrowanie w bazie.** Szukanie, filtry i stronicowanie robi SQL, więc API nie wczytuje całej
  tabeli. `total` liczy drugie zapytanie z tymi samymi filtrami.
- **Zapis przed AI.** Zgłoszenie jest w bazie, zanim zapytamy model, więc awaria AI go nie zgubi.
  Etykiety zapisujemy tylko wtedy, gdy oba pola nadal są puste, żeby nie nadpisać człowieka.
- **Sprawdzanie odpowiedzi modelu.** Model dostaje schemat z dozwolonymi wartościami, ale nie każdy
  dostawca pilnuje go dokładnie, a klient może wpisać w opis polecenie dla modelu. Dlatego odpowiedź
  sprawdza jeszcze Pydantic.
- **Brak migracji.** Tabela powstaje przy starcie z `models.py`. Po zmianie kolumn trzeba skasować
  lokalną bazę, co przy przykładowych danych nic nie kosztuje.
- **Dane startowe w JSONL i skrypcie.** Jedno zgłoszenie w wierszu łatwo przeczytać i porównać
  w Git, a `seed.py` ładuje je tylko do pustej tabeli, więc restart niczego nie dubluje.

## Świadomie pominięte

- **Logowanie i uprawnienia.** Potrzebne, gdy z aplikacji korzysta więcej niż jedna osoba albo trafiają
  do niej prawdziwe dane klientów. Teraz porty są dostępne tylko z Twojego komputera (127.0.0.1), ale
  skrzynkę może otworzyć każdy, kto ma do niego dostęp, bo nie ma logowania.
- **HTTPS.** Potrzebny, gdy aplikacja jest dostępna przez sieć.
- **Migracje.** Potrzebne, gdy w bazie są dane, których nie wolno skasować przy zmianie kolumn.
- **Kolejka do AI.** Potrzebna, gdy zgłoszeń przychodzi wiele naraz, klient nie może czekać
  na model albo nieudane próby trzeba ponawiać.

## Znane ograniczenia

- Uszkodzony Unicode w treści zgłoszenia (np. `"\ud800"`) daje przy dodawaniu i edycji błąd 500
  zamiast 422.
- Testy w przeglądarce działają tylko w Chromium.
- Filtry i numer strony znikają po odświeżeniu, bo nie ma ich w adresie.

## Testy

Żaden test nie pyta prawdziwego modelu, także wtedy, gdy klucz jest w `.env`.

Testy API działają na osobnej bazie trzymanej w pamięci:

```bash
docker compose run --build --rm test
```

Testy w przeglądarce (Playwright) mają własną kopię API i strony, ale używają bazy aplikacji i usuwają
z niej zgłoszenia, które dodały. Pierwsze uruchomienie pobiera duży obraz z przeglądarką.

```bash
docker compose run --build --rm e2e
```

Kontrola stylu i typów:

```bash
docker compose run --build --rm --no-deps test ruff check .
```

```bash
docker compose run --build --rm --no-deps e2e sh -c "npm run lint && npm run typecheck"
```

Zatrzymanie wszystkiego razem z usługami testowymi:

```bash
docker compose --profile test down
```

## Struktura

```
backend/app/            kod API, klasyfikator i skrypty
backend/data/           przykładowe zgłoszenia
backend/tests/          testy API
frontend/src/           skrzynka firmy i wspólny kod
frontend/src/contact/   strona dla klientów
frontend/tests/         testy w przeglądarce
```
