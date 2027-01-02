import { randomUUID } from "node:crypto";

import { type APIRequestContext, expect, type Page, test } from "@playwright/test";

import type { Ticket, TicketInput, TicketPage } from "../src/types";

/** Unikalny tekst w opisie każdego zgłoszenia z testu: po nim szukamy i po nim sprzątamy. */
let marker: string;
let consoleErrors: string[];

test.beforeEach(async ({ page }) => {
  marker = randomUUID();
  consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));
  await page.goto("/");
  await expect(page.getByText(/Liczba wyników: \d+/)).toBeVisible();
});

test.afterEach(async ({ request }) => {
  const response = await request.get("/api/tickets", { params: { search: marker, limit: 100 } });
  const { items } = (await response.json()) as TicketPage;
  for (const ticket of items) await request.delete(`/api/tickets/${ticket.id}`);

  expect(consoleErrors).toEqual([]);
});

async function addTicket(request: APIRequestContext, fields: Partial<TicketInput> = {}) {
  const data = {
    title: "Zgłoszenie testowe",
    description: `Opis ${marker}`,
    customer_name: "Jan Testowy",
    customer_email: "jan.testowy@example.com",
    ...fields,
  };
  const response = await request.post("/api/tickets", { data });
  expect(response.status()).toBe(201);
  return (await response.json()) as Ticket;
}

/** Wpisuje marker w wyszukiwarkę i czeka, aż lista pokaże dokładnie tyle zgłoszeń. */
async function searchForMarker(page: Page, expectedTotal: number) {
  await page.getByLabel("Szukaj").fill(marker);
  await expect(page.getByText(`Liczba wyników: ${expectedTotal}`, { exact: true })).toBeVisible();
}

/** Tytuły na liście są przyciskami otwierającymi szczegóły. */
function listedTitles(page: Page) {
  return page.getByRole("table").getByRole("button");
}

test("klient wysyła formularz, a zgłoszenie trafia do skrzynki", async ({ page }) => {
  await page.goto("/kontakt");
  await page.getByLabel("Czego dotyczy zgłoszenie?").fill("Nie działa skaner");
  await page.getByLabel("Opisz, co się stało").fill(`Skaner nie reaguje. ${marker}`);
  await page.getByLabel("Imię i nazwisko").fill("Anna Testowa");
  await page.getByLabel("E-mail").fill("anna.testowa@example.com");
  await page.getByRole("button", { name: "Wyślij zgłoszenie" }).click();
  await expect(page.getByRole("heading", { name: "Mamy Twoje zgłoszenie" })).toBeVisible();

  await page.goto("/");
  await searchForMarker(page, 1);
  const row = page.getByRole("row", { name: "Nie działa skaner" });
  await expect(row).toContainText("Anna Testowa");
  // Testowe API nie ma klucza do modelu, więc zgłoszenie czeka na ręczny wybór.
  await expect(row).toContainText("bez kategorii");
});

test("formularz pokazuje błąd przy polu i nie kasuje tekstu", async ({ page }) => {
  await page.goto("/kontakt");
  await page.getByLabel("Czego dotyczy zgłoszenie?").fill("Mój temat");
  await page.getByLabel("E-mail").fill("to nie jest adres");
  await page.getByRole("button", { name: "Wyślij zgłoszenie" }).click();

  await expect(page.getByLabel("E-mail")).toHaveAccessibleDescription(
    "Podaj adres w formacie nazwa@example.com.",
  );
  await expect(page.getByLabel("Opisz, co się stało")).toHaveAccessibleDescription(
    "To pole jest wymagane.",
  );
  await expect(page.getByLabel("Czego dotyczy zgłoszenie?")).toHaveAccessibleDescription("");
  await expect(page.getByLabel("Czego dotyczy zgłoszenie?")).toHaveValue("Mój temat");
  await expect(page.getByLabel("E-mail")).toHaveValue("to nie jest adres");

  // Chrome sam wpisuje do konsoli każdą odpowiedź 422, tutaj jest ona zamierzona.
  expect(consoleErrors).toEqual([expect.stringContaining("422")]);
  consoleErrors = [];
});

test("lista i szczegóły mówią, kto nadał kategorię", async ({ page, request }) => {
  await addTicket(request, { title: "Od pracownika", category: "awaria" });
  await addTicket(request, { title: "Od AI", category: "płatności" });
  await addTicket(request, { title: "Bez etykiet" });
  // Testowe API nie ma klucza, więc podpis AI dopisujemy do jego odpowiedzi.
  await page.route("**/api/tickets?*", async (route) => {
    const response = await route.fetch();
    const { items, total } = (await response.json()) as TicketPage;
    const signed = items.map((ticket) =>
      ticket.title === "Od AI" ? { ...ticket, classified_by: "ai" } : ticket,
    );
    await route.fulfill({ response, json: { items: signed, total } });
  });
  await searchForMarker(page, 3);

  await expect(page.getByRole("columnheader", { name: "Kategorię nadał" })).toBeVisible();
  const cell = (title: string, name: string) =>
    page.getByRole("row", { name: title }).getByRole("cell", { name, exact: true });
  await expect(cell("Od AI", "AI")).toBeVisible();
  await expect(cell("Od pracownika", "pracownik")).toBeVisible();
  await expect(cell("Bez etykiet", "jeszcze nikt")).toBeVisible();

  await page.getByRole("button", { name: "Od pracownika" }).click();
  const details = page.getByRole("dialog").getByRole("definition");
  await expect(details.filter({ hasText: /^pracownik$/ })).toBeVisible();
});

test("po powrocie na kartę skrzynka pokazuje nowe zgłoszenia", async ({ page, request }) => {
  await searchForMarker(page, 0);
  await addTicket(request, { title: "Przyszło w międzyczasie" });

  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

  await expect(listedTitles(page)).toHaveText(["Przyszło w międzyczasie"]);
});

test("łączy dwa filtry naraz, a Wyczyść je usuwa", async ({ page, request }) => {
  await addTicket(request, { title: "Oba", category: "awaria", status: "zamknięte" });
  await addTicket(request, { title: "Tylko kategoria", category: "awaria", status: "nowe" });
  await addTicket(request, { title: "Tylko status", category: "pytanie", status: "zamknięte" });
  await searchForMarker(page, 3);

  await page.getByLabel("Kategoria").selectOption("awaria");
  await page.getByLabel("Status").selectOption("zamknięte");
  await expect(listedTitles(page)).toHaveText(["Oba"]);

  await page.getByRole("button", { name: "Wyczyść" }).click();
  await expect(page.getByLabel("Szukaj")).toHaveValue("");
  await expect(page.getByLabel("Kategoria")).toHaveValue("");
  await expect(page.getByLabel("Status")).toHaveValue("");
});

test("filtruje po priorytecie i braku kategorii", async ({ page, request }) => {
  await addTicket(request, { title: "Pilne bez kategorii", priority: "wysoki" });
  await addTicket(request, { title: "Pilna awaria", priority: "wysoki", category: "awaria" });
  await addTicket(request, { title: "Drobiazg", priority: "niski" });
  await searchForMarker(page, 3);

  await page.getByLabel("Priorytet").selectOption("wysoki");
  await expect(listedTitles(page)).toHaveText(["Pilna awaria", "Pilne bez kategorii"]);
  await page.getByLabel("Kategoria").selectOption("bez kategorii");
  await expect(listedTitles(page)).toHaveText(["Pilne bez kategorii"]);
});

test("zmiana filtra wraca na pierwszą stronę", async ({ page, request }) => {
  // 21 zgłoszeń to dwie strony, a filtr nic nie odrzuca, więc nadal są dwie.
  await Promise.all(Array.from({ length: 21 }, () => addTicket(request, { status: "w toku" })));
  await searchForMarker(page, 21);
  await page.getByRole("button", { name: "Następna" }).click();
  await expect(page.getByText("Strona 2 z 2")).toBeVisible();
  await expect(listedTitles(page)).toHaveCount(1);

  await page.getByLabel("Status").selectOption("w toku");

  await expect(page.getByText("Strona 1 z 2")).toBeVisible();
  await expect(listedTitles(page)).toHaveCount(20);
});

test("szukanie czeka na koniec pisania i pomija starą odpowiedź", async ({ page, request }) => {
  await addTicket(request, { title: "Z nowej odpowiedzi" });
  const searches: (string | null)[] = [];
  await page.route("**/api/tickets?*", async (route) => {
    const search = new URL(route.request().url()).searchParams.get("search");
    searches.push(search);
    // Pierwsze szukanie odpowiada dopiero po drugim.
    if (search === "drukarka") await new Promise((resolve) => setTimeout(resolve, 1500));
    // Przeglądarka mogła już przerwać to żądanie, wtedy nie ma komu odpowiedzieć.
    await route.continue().catch(() => {});
  });

  await page.getByLabel("Szukaj").pressSequentially("drukarka", { delay: 30 });
  await expect.poll(() => searches).toEqual(["drukarka"]);
  await searchForMarker(page, 1);
  await page.waitForTimeout(1500);

  // Tytuł, a nie liczba: stara odpowiedź też może mieć jeden wynik.
  await expect(listedTitles(page)).toHaveText(["Z nowej odpowiedzi"]);
  expect(searches).toEqual(["drukarka", marker]);
});

test("zmienia status i wysyła tylko zmienione pole", async ({ page, request }) => {
  await addTicket(request, { title: "Do zamknięcia" });
  await searchForMarker(page, 1);
  await page.getByRole("button", { name: "Do zamknięcia" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Opis")).toHaveValue(`Opis ${marker}`);

  const patch = page.waitForRequest((sent) => sent.method() === "PATCH");
  await dialog.getByLabel("Status").selectOption("zamknięte");
  await dialog.getByRole("button", { name: "Zapisz zmiany" }).click();

  expect((await patch).postDataJSON()).toEqual({ status: "zamknięte" });
  await expect(page.getByRole("row", { name: "Do zamknięcia" })).toContainText("zamknięte");
});

test("usuwa zgłoszenie dopiero po potwierdzeniu", async ({ page, request }) => {
  await addTicket(request, { title: "Do usunięcia" });
  await searchForMarker(page, 1);
  await page.getByRole("button", { name: "Do usunięcia" }).click();

  await page.getByRole("button", { name: "Usuń zgłoszenie" }).click();
  await page.getByRole("button", { name: "Nie usuwaj" }).click();
  await page.getByRole("button", { name: "Usuń zgłoszenie" }).click();
  await page.getByRole("button", { name: "Tak, usuń" }).click();

  await expect(page.getByText(/Usunięto zgłoszenie nr \d+/)).toBeVisible();
  await expect(page.getByText("Brak zgłoszeń pasujących do filtrów.")).toBeVisible();
});

test("po błędzie pozwala spróbować ponownie", async ({ page }) => {
  await page.route("**/api/tickets?*", (route) => route.abort(), { times: 1 });
  await page.getByLabel("Status").selectOption("nowe");
  await expect(page.getByRole("alert")).toContainText("Brak połączenia z serwerem.");

  await page.getByRole("button", { name: "Spróbuj ponownie" }).click();

  await expect(page.getByText(/Liczba wyników: \d+/)).toBeVisible();
  await expect(page.getByLabel("Status")).toHaveValue("nowe");
  // Zerwane połączenie było celowe, przeglądarka zapisała je w konsoli.
  expect(consoleErrors).toEqual([expect.stringContaining("Failed to load resource")]);
  consoleErrors = [];
});
