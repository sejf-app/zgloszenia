"""Endpointy REST pod /api/tickets."""

from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Path, Query
from sqlalchemy import func, or_, select, update
from sqlalchemy.orm import Session

from app.classifier import classify
from app.db import SessionDep
from app.models import Category, Priority, Status, Ticket
from app.schemas import NO_NUL, TicketCreate, TicketPage, TicketRead, TicketUpdate

router = APIRouter(prefix="/api/tickets", tags=["Zgłoszenia"])

# Kolumna id to INTEGER, większej liczby baza nie przyjmie.
MAX_INTEGER = 2_147_483_647
TicketId = Annotated[int, Path(ge=1, le=MAX_INTEGER)]

# Opis odpowiedzi 404 widoczny w /docs.
NOT_FOUND = {404: {"description": "Nie ma takiego zgłoszenia"}}


def find_ticket(session: Session, ticket_id: int) -> Ticket:
    ticket = session.get(Ticket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="Nie ma takiego zgłoszenia")
    return ticket


@router.get("", summary="Lista zgłoszeń", response_model=TicketPage)
def list_tickets(
    session: SessionDep,
    search: Annotated[
        str | None, Query(pattern=NO_NUL, description="Szukany tekst w tytule lub opisie")
    ] = None,
    category: Annotated[
        Category | Literal["brak"] | None,
        Query(description="Kategoria; „brak” zwraca zgłoszenia bez kategorii"),
    ] = None,
    status: Status | None = None,
    priority: Priority | None = None,
    limit: Annotated[int, Query(ge=1, le=100, description="Ile zgłoszeń zwrócić")] = 20,
    offset: Annotated[int, Query(ge=0, le=MAX_INTEGER, description="Ile pominąć")] = 0,
):
    """Zwraca zgłoszenia od najnowszych i total, czyli liczbę pasujących. Filtry można łączyć."""
    query = select(Ticket)
    if search:
        # autoescape sprawia, że % i _ są zwykłymi znakami, a nie symbolami LIKE.
        query = query.where(
            or_(
                Ticket.title.icontains(search, autoescape=True),
                Ticket.description.icontains(search, autoescape=True),
            )
        )
    if category == "brak":
        query = query.where(Ticket.category.is_(None))
    elif category:
        query = query.where(Ticket.category == category)
    if status:
        query = query.where(Ticket.status == status)
    if priority:
        query = query.where(Ticket.priority == priority)

    total = session.scalar(select(func.count()).select_from(query.subquery()))
    # id rozstrzyga kolejność zgłoszeń z tą samą datą, dzięki temu strony się nie mieszają.
    page = query.order_by(Ticket.created_at.desc(), Ticket.id.desc()).limit(limit).offset(offset)
    return {"items": session.scalars(page).all(), "total": total}


@router.get(
    "/{ticket_id}", summary="Jedno zgłoszenie", response_model=TicketRead, responses=NOT_FOUND
)
def get_ticket(ticket_id: TicketId, session: SessionDep):
    """Zwraca zgłoszenie o podanym id albo 404."""
    return find_ticket(session, ticket_id)


@router.post(
    "",
    summary="Nowe zgłoszenie",
    response_model=TicketRead,
    status_code=201,
    responses=NOT_FOUND,
)
def create_ticket(data: TicketCreate, session: SessionDep):
    """Dodaje zgłoszenie. Kategorię i priorytet podaje człowiek albo dobiera je AI.

    Podanie któregoś z nich ustawia classified_by = człowiek i AI nie jest pytane.
    Gdy AI zawiedzie, zgłoszenie i tak jest zapisane, a oba pola zostają puste.
    """
    ticket = Ticket(**data.model_dump())
    labels_given = data.category is not None or data.priority is not None
    if labels_given:
        ticket.classified_by = "człowiek"
    session.add(ticket)
    # flush nadaje id przed commitem. Odczyt ticket.id po commicie otworzyłby nową transakcję.
    session.flush()
    ticket_id = ticket.id
    session.commit()

    if not labels_given:
        add_ai_labels(session, ticket_id, data)
    # Zgłoszenie mogło zniknąć podczas czekania na model, wtedy odpowiedzią jest 404.
    return find_ticket(session, ticket_id)


def add_ai_labels(session: Session, ticket_id: int, data: TicketCreate) -> None:
    """Pyta model i zapisuje jego etykiety, o ile nikt nie wpisał ich w tym czasie."""
    labels = classify(data.title, data.description)
    if labels is None:
        return
    session.execute(
        update(Ticket)
        .where(Ticket.id == ticket_id, Ticket.category.is_(None), Ticket.priority.is_(None))
        .values(category=labels.category, priority=labels.priority, classified_by="ai")
    )
    session.commit()


@router.patch(
    "/{ticket_id}", summary="Zmiana zgłoszenia", response_model=TicketRead, responses=NOT_FOUND
)
def update_ticket(ticket_id: TicketId, data: TicketUpdate, session: SessionDep):
    """Zmienia tylko podane pola.

    Zmiana kategorii lub priorytetu ustawia classified_by = człowiek.
    Gdy oba pola są puste, classified_by też jest puste.
    """
    ticket = find_ticket(session, ticket_id)
    old_classification = (ticket.category, ticket.priority)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(ticket, field, value)
    if not ticket.category and not ticket.priority:
        ticket.classified_by = None
    elif (ticket.category, ticket.priority) != old_classification:
        ticket.classified_by = "człowiek"
    session.commit()
    return ticket


@router.delete("/{ticket_id}", summary="Usunięcie zgłoszenia", status_code=204, responses=NOT_FOUND)
def delete_ticket(ticket_id: TicketId, session: SessionDep) -> None:
    """Usuwa zgłoszenie na stałe."""
    session.delete(find_ticket(session, ticket_id))
    session.commit()
