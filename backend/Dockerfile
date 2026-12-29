FROM python:3.14.11-slim

WORKDIR /app
# Bez buforowania logi od razu trafiają do docker compose logs.
ENV PYTHONUNBUFFERED=1

# Najpierw same biblioteki: zmiana kodu nie wymusza ponownej instalacji.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
