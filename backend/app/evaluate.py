"""Porównuje etykiety od AI z etykietami wzorcowymi. Uruchomienie: python -m app.evaluate

Etykiety wzorcowe z tickets.jsonl też napisał model AI, a nie człowiek. Wynik mówi więc,
jak często dwa modele się zgadzają, a nie jak często mają rację.
Pyta prawdziwy model, więc wymaga klucza i kosztuje. Nie używa bazy.
"""

import asyncio
import json
import time
from typing import get_args

from app.classifier import ask_model, read_labels
from app.config import OPENROUTER_API_KEY, OPENROUTER_MODEL
from app.models import Category
from app.seed import DATA_FILE

PER_CATEGORY = 8  # razy pięć kategorii daje 40 zgłoszeń, kategorii „inne” wśród nich nie ma


def pick_tickets() -> list[dict]:
    """Pierwsze zgłoszenia z pliku, po tyle samo z każdej kategorii.

    Tylko z etykietami wzorcowymi: porównanie AI z etykietami od AI nic by nie mówiło.
    """
    with DATA_FILE.open(encoding="utf-8") as file:
        tickets = [json.loads(line) for line in file]
    tickets = [ticket for ticket in tickets if ticket["classified_by"] == "człowiek"]
    picked = []
    for category in get_args(Category):
        picked += [ticket for ticket in tickets if ticket["category"] == category][:PER_CATEGORY]
    return picked


def evaluate() -> None:
    tickets = pick_tickets()
    same_category = same_priority = 0
    times = []
    cost = 0.0
    mistakes = []

    for ticket in tickets:
        started = time.perf_counter()
        try:
            answer = asyncio.run(ask_model(ticket["title"], ticket["description"]))
            cost += answer["usage"]["cost"]
            labels = read_labels(answer)
        except Exception as error:
            # Brak odpowiedzi liczy się jako niezgodność, tak samo jak w aplikacji.
            mistakes.append(f"{ticket['title']}: brak etykiet ({type(error).__name__})")
            continue
        finally:
            times.append(time.perf_counter() - started)

        same_category += labels.category == ticket["category"]
        same_priority += labels.priority == ticket["priority"]
        for name in ("category", "priority"):
            expected, received = ticket[name], getattr(labels, name)
            if expected != received:
                mistakes.append(f"{ticket['title']}: wzorzec {expected}, AI {received}")

    total = len(tickets)
    print(f"Model: {OPENROUTER_MODEL}")
    print(f"Zgodność kategorii z etykietami wzorcowymi: {same_category}/{total}")
    print(f"Zgodność priorytetu z etykietami wzorcowymi: {same_priority}/{total}")
    print(f"Czas: średnio {sum(times) / total:.1f} s, najdłużej {max(times):.1f} s")
    print(f"Koszt: {cost:.5f} USD za {total} zgłoszeń")
    print("Pomyłki:")
    for mistake in mistakes:
        print(f"- {mistake}")


if __name__ == "__main__":
    if not OPENROUTER_API_KEY:
        raise SystemExit("Brak klucza OPENROUTER_API_KEY w .env")
    evaluate()
