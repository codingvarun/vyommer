#!/usr/bin/env python3
# -- Vyommer Backend Dockerfile --
# Multi-stage build: deps stage → runtime stage

FROM python:3.14-slim AS base

WORKDIR /app

# Install system deps needed by asyncpg / PostGIS drivers
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Install uv for fast dependency resolution
RUN pip install uv --no-cache-dir

# ── deps stage: install Python packages ──────────────────────────────
FROM base AS deps

ENV UV_PROJECT_ENVIRONMENT=/opt/venv
COPY pyproject.toml uv.lock ./

# Install production deps only (no dev extras)
RUN uv sync --no-dev

# ── runtime stage ─────────────────────────────────────────────────────
FROM base AS runtime

ENV UV_PROJECT_ENVIRONMENT=/opt/venv
# Copy installed packages from the deps stage
COPY --from=deps /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

# Copy shared types package (mounted as volume in docker-compose for dev)
COPY --from=deps /app /app

# Copy app source (overridden by volume mount in docker-compose dev mode)
COPY app/ ./app/

# Expose API port
EXPOSE 8000

# Healthcheck — matches /health endpoint
HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
