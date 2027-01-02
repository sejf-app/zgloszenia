"""Tabela tickets i dozwolone wartości jej pól."""

from datetime import datetime
from typing import Literal, get_args

from sqlalchemy import DateTime, Enum, String, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

# Jedno źródło dozwolonych wartości dla backendu: Pydantic, CHECK w bazie i schemat dla AI.
Category = Literal["awaria", "pytanie", "płatności", "reklamacja", "propozycja", "inne"]
Priority = Literal["niski", "normalny", "wysoki"]
Status = Literal["nowe", "w toku", "zamknięte"]
ClassifiedBy = Literal["ai", "człowiek"]


def one_of(allowed, name: str) -> Enum:
    """Kolumna tekstowa z ograniczeniem CHECK (kolumna IN (...)) o podanej nazwie."""
    return Enum(*get_args(allowed), name=name, native_enum=False, create_constraint=True)


class Base(DeclarativeBase):
    pass


class Ticket(Base):
    __tablename__ = "tickets"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text)
    customer_name: Mapped[str] = mapped_column(String(200))
    customer_email: Mapped[str] = mapped_column(String(254))
    category: Mapped[Category | None] = mapped_column(one_of(Category, "ck_category"))
    priority: Mapped[Priority | None] = mapped_column(one_of(Priority, "ck_priority"))
    status: Mapped[Status] = mapped_column(one_of(Status, "ck_status"), server_default="nowe")
    classified_by: Mapped[ClassifiedBy | None] = mapped_column(
        one_of(ClassifiedBy, "ck_classified_by")
    )
    # Daty wpisuje baza; timezone=True daje typ TIMESTAMP WITH TIME ZONE.
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
