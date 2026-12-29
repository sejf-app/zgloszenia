"""Ładuje przykładowe zgłoszenia do pustej tabeli. Uruchomienie: python -m app.seed"""

import json
from datetime import datetime
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import engine
from app.models import Base, Ticket

DATA_FILE = Path(__file__).parent.parent / "data" / "tickets.jsonl"


def seed(session: Session) -> int:
    """Zwraca liczbę dodanych zgłoszeń; 0, gdy w tabeli już coś jest."""
    if session.scalar(select(Ticket.id).limit(1)) is not None:
        return 0
    with DATA_FILE.open(encoding="utf-8") as file:
        rows = [json.loads(line) for line in file]
    for row in rows:
        row["created_at"] = datetime.fromisoformat(row["created_at"])
        row["updated_at"] = datetime.fromisoformat(row["updated_at"])
        session.add(Ticket(**row))
    session.commit()
    return len(rows)


if __name__ == "__main__":
    # Skrypt działa przed startem API, więc sam zakłada tabelę, jeśli jej nie ma.
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        print(f"Seed: dodano {seed(session)} zgłoszeń")
