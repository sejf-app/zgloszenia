"""Ustawienia aplikacji. Jedyne ustawienie to adres bazy, podaje go docker-compose.yml."""

import os

DATABASE_URL = os.environ["DATABASE_URL"]
