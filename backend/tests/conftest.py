"""Wspólne przygotowanie testów: pusta tabela, klient HTTP i podstawiony model AI."""

from functools import partial

import httpx2
import pytest
from fastapi.testclient import TestClient

from app import classifier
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


@pytest.fixture(autouse=True)
def no_api_key(monkeypatch):
    """Bez klucza classify() nie wysyła niczego, więc żaden test nie zapyta prawdziwego modelu."""
    monkeypatch.setattr(classifier, "OPENROUTER_API_KEY", "")


@pytest.fixture
def fake_model(monkeypatch):
    """Podstawia model: test podaje funkcję, która dostaje żądanie i zwraca odpowiedź HTTP.

    Zwraca listę, do której trafiają wysłane żądania.
    """

    def install(handler):
        requests = []

        def record(request):
            requests.append(request)
            return handler(request)

        fake_client = partial(httpx2.AsyncClient, transport=httpx2.MockTransport(record))
        monkeypatch.setattr(httpx2, "AsyncClient", fake_client)
        monkeypatch.setattr(classifier, "OPENROUTER_API_KEY", "klucz-testowy")
        return requests

    return install
