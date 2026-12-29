"""Baza sama pilnuje dozwolonych wartości, nawet z pominięciem API."""

import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.db import engine


@pytest.mark.parametrize("column", ["category", "priority", "status", "classified_by"])
def test_check_rejects_unknown_value(client, add_ticket, column):
    add_ticket()

    with engine.connect() as connection, pytest.raises(IntegrityError, match=f"ck_{column}"):
        connection.execute(text(f"UPDATE tickets SET {column} = 'x'"))
