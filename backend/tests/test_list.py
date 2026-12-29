"""Lista: filtry, wyszukiwanie, kolejność i stronicowanie."""

from datetime import UTC, datetime

import pytest
from sqlalchemy.orm import Session

from app.db import engine
from app.models import Ticket


def titles(client, **params):
    """Tytuły z listy; przy okazji sprawdza, że total zgadza się z liczbą wyników."""
    response = client.get("/api/tickets", params=params)
    assert response.status_code == 200
    page = response.json()
    assert page["total"] == len(page["items"])
    return [ticket["title"] for ticket in page["items"]]


@pytest.mark.parametrize(
    ("field", "wanted", "other"),
    [
        ("category", "awaria", "pytanie"),
        ("status", "w toku", "nowe"),
        ("priority", "wysoki", "niski"),
    ],
)
def test_single_filter(client, add_ticket, field, wanted, other):
    add_ticket(title="szukane", **{field: wanted})
    add_ticket(title="inne", **{field: other})

    assert titles(client, **{field: wanted}) == ["szukane"]


def test_filter_without_category(client, add_ticket):
    add_ticket(title="bez kategorii")
    add_ticket(title="z kategorią", category="awaria")

    assert titles(client, category="brak") == ["bez kategorii"]


def test_two_filters_together(client, add_ticket):
    add_ticket(title="oba", category="awaria", status="zamknięte")
    add_ticket(title="tylko kategoria", category="awaria", status="nowe")
    add_ticket(title="tylko status", category="pytanie", status="zamknięte")

    assert titles(client, category="awaria", status="zamknięte") == ["oba"]


def test_search_and_filter_together(client, add_ticket):
    add_ticket(title="Drukarka A", priority="wysoki")
    add_ticket(title="Drukarka B", priority="niski")
    add_ticket(title="Skaner", description="Nie skanuje.", priority="wysoki")

    assert titles(client, search="drukarka", priority="wysoki") == ["Drukarka A"]


def test_search_in_title_and_description_ignores_case(client, add_ticket):
    add_ticket(title="Żółta ŁADOWARKA", description="Opis")
    add_ticket(title="Tytuł", description="Zepsuta ładowarka")
    add_ticket(title="Kabel", description="Opis")

    assert titles(client, search="ŁaDoWaRkA") == ["Tytuł", "Żółta ŁADOWARKA"]


@pytest.mark.parametrize(
    ("search", "literal", "lookalike"),
    [
        ("100%", "Bateria 100%", "Bateria 1000 mAh"),
        ("a_b", "Plik a_b", "Plik axb"),
        ("c/d", "Ścieżka c/d", "Ścieżka cd"),
    ],
)
def test_search_treats_special_characters_literally(client, add_ticket, search, literal, lookalike):
    add_ticket(title=literal)
    add_ticket(title=lookalike)

    assert titles(client, search=search) == [literal]


def test_pagination_covers_everything_in_stable_order(client):
    old = datetime(2026, 1, 1, tzinfo=UTC)
    new = datetime(2026, 1, 2, tzinfo=UTC)
    # Najnowsze zgłoszenie ma najniższe id, a cztery pozostałe mają identyczną datę.
    with Session(engine) as session:
        for created_at in [new, old, old, old, old]:
            session.add(
                Ticket(
                    title="t",
                    description="o",
                    customer_name="k",
                    customer_email="k@example.com",
                    created_at=created_at,
                )
            )
            session.flush()
        session.commit()

    pages = [
        client.get("/api/tickets", params={"limit": 2, "offset": offset}).json()
        for offset in (0, 2, 4)
    ]

    assert [[ticket["id"] for ticket in page["items"]] for page in pages] == [[1, 5], [4, 3], [2]]
    assert [page["total"] for page in pages] == [5, 5, 5]


@pytest.mark.parametrize(
    "bad",
    [{"status": "otwarte"}, {"category": "inna"}, {"limit": 0}, {"limit": 101}, {"offset": -1}],
)
def test_bad_parameters_are_422(client, bad):
    assert client.get("/api/tickets", params=bad).status_code == 422
