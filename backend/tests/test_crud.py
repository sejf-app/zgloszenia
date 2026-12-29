"""Dodanie, odczyt, zmiana i usunięcie jednego zgłoszenia."""

from datetime import datetime

import pytest

VALID = {
    "title": "Pytanie o fakturę",
    "description": "Kiedy dostanę fakturę?",
    "customer_name": "Anna Testowa",
    "customer_email": "anna.testowa@example.com",
}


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


@pytest.mark.parametrize("change", [{"category": "pytanie"}, {"priority": "wysoki"}])
def test_update_of_classification_is_marked_as_human(client, add_ticket, change):
    ticket = add_ticket(category="awaria", priority="niski")

    changed = client.patch(f"/api/tickets/{ticket['id']}", json=change).json()

    assert changed["classified_by"] == "człowiek"


def test_same_classification_is_not_a_change(client, add_ticket):
    ticket = add_ticket(category="awaria", priority="niski")

    same = {"category": "awaria", "priority": "niski"}
    changed = client.patch(f"/api/tickets/{ticket['id']}", json=same).json()

    assert changed["classified_by"] is None


def test_category_can_be_cleared(client, add_ticket):
    ticket = add_ticket(category="awaria")

    changed = client.patch(f"/api/tickets/{ticket['id']}", json={"category": None}).json()

    assert changed["category"] is None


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
