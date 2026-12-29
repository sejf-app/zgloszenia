"""Punkt startowy: tworzy tabelę i składa aplikację."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app import tickets
from app.db import engine
from app.models import Base


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Kod przed yield działa raz, przy starcie. create_all pomija istniejące tabele."""
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="Zgłoszenia", version="0.1.0", lifespan=lifespan)
app.include_router(tickets.router)
