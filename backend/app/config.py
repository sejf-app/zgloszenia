"""Ustawienia aplikacji ze zmiennych środowiskowych, podaje je docker-compose.yml."""

import os

DATABASE_URL = os.environ["DATABASE_URL"]

# Pusty klucz wyłącza klasyfikację przez AI, reszta aplikacji działa bez zmian.
OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "")
# „or”, a nie wartość domyślna get(): Compose przekazuje nieustawioną zmienną jako pusty tekst.
OPENROUTER_MODEL = os.environ.get("OPENROUTER_MODEL") or "openai/gpt-6-luna"
