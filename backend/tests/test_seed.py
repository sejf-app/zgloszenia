"""Ładowanie przykładowych danych."""

from sqlalchemy.orm import Session

from app.db import engine
from app.seed import seed


def test_seed_twice_does_not_duplicate(client):
    with Session(engine) as session:
        assert seed(session) == 150
        assert seed(session) == 0

    assert client.get("/api/tickets").json()["total"] == 150


def test_seed_leaves_existing_data_alone(client, add_ticket):
    add_ticket()

    with Session(engine) as session:
        assert seed(session) == 0

    assert client.get("/api/tickets").json()["total"] == 1
