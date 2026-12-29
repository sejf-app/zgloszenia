"""Wspólne przygotowanie testów: pusta tabela i klient HTTP przed każdym testem."""

import pytest
from fastapi.testclient import TestClient

from app.db import engine
from app.main import app
from app.models import Base

# Testy kasują tabelę, więc nie mogą ruszyć na zwykłej bazie.
if not engine.url.database.endswith("_test"):
    pytest.exit("Testy wymagają bazy z końcówką _test: docker compose run --build --rm test", 1)


@pytest.fixture
def client():
    Base.metadata.drop_all(engine)
    # Wejście do bloku with uruchamia start aplikacji, który tworzy tabelę na nowo.
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def add_ticket(client):
    """Dodaje zgłoszenie przez API; test podaje tylko pola, które są dla niego ważne."""

    def add(**fields):
        data = {
            "title": "Nie działa drukarka",
            "description": "Drukarka nie reaguje na włącznik.",
            "customer_name": "Jan Testowy",
            "customer_email": "jan.testowy@example.com",
        }
        response = client.post("/api/tickets", json=data | fields)
        assert response.status_code == 201
        return response.json()

    return add
