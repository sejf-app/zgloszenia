"""Kształt danych, które API przyjmuje i zwraca."""

from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from app.models import Category, ClassifiedBy, Priority, Status

# PostgreSQL nie przyjmuje znaku NUL w tekście, więc odrzucamy go tutaj (422 zamiast 500).
NO_NUL = r"^[^\x00]*$"

ShortText = Annotated[str, Field(min_length=1, max_length=200, pattern=NO_NUL)]
LongText = Annotated[str, Field(min_length=1, max_length=5000, pattern=NO_NUL)]
# Prosty wzorzec „coś@domena.końcówka” wystarcza i nie wymaga dodatkowej biblioteki.
Email = Annotated[str, Field(max_length=254, pattern=r"^[^@\s\x00]+@[^@\s\x00]+\.[^@\s\x00]+$")]


class TicketInput(BaseModel):
    """Wspólne zasady dla danych od klienta API.

    extra="forbid": nieznane pole, a także id, classified_by i daty, kończy się błędem 422.
    """

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class TicketCreate(TicketInput):
    title: ShortText
    description: LongText
    customer_name: ShortText
    customer_email: Email
    category: Category | None = None
    priority: Priority | None = None
    status: Status = "nowe"


class TicketUpdate(TicketInput):
    """Wszystkie pola są opcjonalne: brak pola oznacza „bez zmian”.

    Pydantic nie sprawdza wartości domyślnych, więc None działa tu tylko jako „nie podano”.
    Jawny null przejdzie wyłącznie w category i priority, bo tylko one mogą być puste.
    """

    title: ShortText = None
    description: LongText = None
    customer_name: ShortText = None
    customer_email: Email = None
    category: Category | None = None
    priority: Priority | None = None
    status: Status = None


class TicketRead(BaseModel):
    # from_attributes pozwala zbudować odpowiedź prosto z obiektu SQLAlchemy.
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str
    customer_name: str
    customer_email: str
    category: Category | None
    priority: Priority | None
    status: Status
    classified_by: ClassifiedBy | None
    created_at: datetime
    updated_at: datetime


class TicketPage(BaseModel):
    items: list[TicketRead]
    total: int
