"""Dodanie, odczyt, zmiana i usunięcie jednego zgłoszenia."""

from datetime import datetime

import pytest
from sqlalchemy import update

from app.db import engine
from app.models import Ticket

VALID = {
    "title": "Pytanie o fakturę",
    "description": "Kiedy dostanę fakturę?",
    "customer_name": "Anna Testowa",
    "customer_email": "anna.testowa@example.com",
}


@pytest.fixture
def ai_ticket(add_ticket):
    """Zgłoszenie z etykietami od AI. API nie pozwala wpisać „ai”, więc robimy to w bazie."""
    ticket = add_ticket(category="awaria", priority="niski")
    with engine.begin() as connection:
        connection.execute(update(Ticket).values(classified_by="ai"))
    return ticket


def test_create_sets_defaults(client):
    response = client.post("/api/tickets", json=VALID)

    assert response.status_code == 201
    ticket = response.json()
    assert VALID.items() <= ticket.items()
    assert ticket["status"] == "nowe"
    assert ticket["category"] is None
    assert ticket["priority"] is None
    assert ticket["classified_by"] is None
    assert datetime.fromisoformat(ticket["created_at"]).tzinfo is not None


@pytest.mark.parametrize("labels", [{"category": "awaria"}, {"priority": "niski"}])
def test_create_with_labels_is_marked_as_human(add_ticket, labels):
    assert add_ticket(**labels)["classified_by"] == "człowiek"


def test_read(client, add_ticket):
    ticket = add_ticket()

    response = client.get(f"/api/tickets/{ticket['id']}")

    assert response.status_code == 200
    assert response.json() == ticket


def test_update_changes_only_given_fields(client, add_ticket):
    ticket = add_ticket(category="awaria")

    response = client.patch(f"/api/tickets/{ticket['id']}", json={"status": "w toku"})

    assert response.status_code == 200
    changed = response.json()
    assert changed["updated_at"] > ticket["updated_at"]
    assert changed == ticket | {"status": "w toku", "updated_at": changed["updated_at"]}


@pytest.mark.parametrize(
    "change",
    [{"category": "pytanie"}, {"priority": "wysoki"}, {"category": None}, {"priority": None}],
)
def test_update_of_classification_is_marked_as_human(client, ai_ticket, change):
    changed = client.patch(f"/api/tickets/{ai_ticket['id']}", json=change).json()

    assert changed["classified_by"] == "człowiek"


def test_same_classification_is_not_a_change(client, ai_ticket):
    same = {"category": "awaria", "priority": "niski", "status": "w toku"}
    changed = client.patch(f"/api/tickets/{ai_ticket['id']}", json=same).json()

    assert changed["classified_by"] == "ai"


def test_clearing_both_labels_clears_classified_by(client, ai_ticket):
    empty = {"category": None, "priority": None}
    changed = client.patch(f"/api/tickets/{ai_ticket['id']}", json=empty).json()

    assert changed["category"] is None
    assert changed["priority"] is None
    assert changed["classified_by"] is None


def test_delete(client, add_ticket):
    url = f"/api/tickets/{add_ticket()['id']}"

    response = client.delete(url)

    assert response.status_code == 204
    assert client.get(url).status_code == 404


def test_missing_ticket_is_404(client):
    assert client.get("/api/tickets/999").status_code == 404
    assert client.patch("/api/tickets/999", json={"status": "nowe"}).status_code == 404
    assert client.delete("/api/tickets/999").status_code == 404


@pytest.mark.parametrize(
    "bad",
    [
        {"title": ""},
        {"title": "   "},
        {"title": "x" * 201},
        {"title": "znak \x00 w tekście"},
        {"title": None},
        {"customer_email": "to nie jest adres"},
        {"category": "inna"},
        {"priority": "pilny"},
        {"status": "otwarte"},
        {"status": None},
        {"classified_by": "ai"},
        {"created_at": "2020-01-01T00:00:00Z"},
        {"updated_at": "2020-01-01T00:00:00Z"},
    ],
)
def test_bad_data_is_422(client, add_ticket, bad):
    ticket = add_ticket()

    assert client.post("/api/tickets", json=VALID | bad).status_code == 422
    assert client.patch(f"/api/tickets/{ticket['id']}", json=bad).status_code == 422


def test_create_requires_title(client):
    without_title = {key: value for key, value in VALID.items() if key != "title"}

    assert client.post("/api/tickets", json=without_title).status_code == 422
