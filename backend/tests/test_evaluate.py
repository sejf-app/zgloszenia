"""Skrypt porównujący AI z etykietami wzorcowymi, także na podstawionym modelu."""

import json
from collections import Counter

import httpx2

from app.evaluate import evaluate, pick_tickets


def test_picks_the_same_number_from_each_category():
    counts = Counter(ticket["category"] for ticket in pick_tickets())

    assert len(counts) == 5
    assert set(counts.values()) == {8}


def test_report_counts_matches_mistakes_and_cost(fake_model, capsys):
    """Model zawsze odpowiada tak samo, a przy ostatnim zgłoszeniu zawodzi."""
    tickets = pick_tickets()
    labels = {"category": "awaria", "priority": "normalny"}
    normal = sum(ticket["priority"] == "normalny" for ticket in tickets[:-1])

    def handler(request):
        if tickets[-1]["title"] in request.content.decode():
            return httpx2.Response(500)
        message = {"message": {"content": json.dumps(labels)}}
        return httpx2.Response(200, json={"choices": [message], "usage": {"cost": 0.001}})

    fake_model(handler)
    evaluate()

    report = capsys.readouterr().out
    assert "Zgodność kategorii z etykietami wzorcowymi: 8/40" in report
    assert f"Zgodność priorytetu z etykietami wzorcowymi: {normal}/40" in report
    assert "Koszt: 0.03900 USD" in report
    assert f"{tickets[-1]['title']}: brak etykiet (HTTPStatusError)" in report
