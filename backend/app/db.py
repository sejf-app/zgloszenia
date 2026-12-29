"""Połączenie z bazą i sesja dla endpointów."""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.config import DATABASE_URL

engine = create_engine(DATABASE_URL)


def get_session() -> Iterator[Session]:
    """Otwiera sesję na czas jednego żądania i zamyka ją po wysłaniu odpowiedzi."""
    with Session(engine) as session:
        yield session


SessionDep = Annotated[Session, Depends(get_session)]
