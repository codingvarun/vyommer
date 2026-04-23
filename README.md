# Vyommer 🌌

> Hyper-local, offline-first environmental intelligence for astrophotographers, farmers, travelers, and smart home enthusiasts — built for India.

[![CI](https://github.com/codingvarun/vyommer/actions/workflows/ci.yml/badge.svg)](https://github.com/codingvarun/vyommer/actions/workflows/ci.yml)

## Architecture

```
vyommer/
├── apps/
│   ├── backend/          # Python FastAPI — data ingestion, processing, BFF API
│   └── mobile/           # React Native (Expo SDK 54 + Expo Router) — iOS & Android
├── packages/
│   ├── shared-types/     # Pydantic schemas (Python) — single source of truth
│   └── design-system/    # React Native design tokens + ThemeProvider (@vyommer/design-system)
├── .github/workflows/    # CI — lint, type-check, pytest, jest, turbo build
├── docker-compose.yml    # Postgres/PostGIS + Redis + Backend API
├── turbo.json            # Turborepo pipeline
└── package.json          # Monorepo root (npm workspaces)
```

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| **Node.js** | ≥ 20 | `nvm install --lts` |
| **Python** | ≥ 3.14 | pyenv or python.org |
| **uv** | latest | `pip install uv` |
| **Docker** | latest | docker.com |
| **Expo CLI** | via npx | included |

## Quick Start

### 1. Clone & install

```bash
git clone https://github.com/codingvarun/vyommer.git
cd vyommer

# Node dependencies (Turborepo + Husky + tools)
nvm use
npm install

# Backend Python dependencies
cd apps/backend
uv sync --extra dev
cp .env.example .env          # Edit DB/API values as needed
cd ../..
```

### 2. Start infrastructure (Postgres + Redis + API)

```bash
docker compose up -d
```

Backend API will be available at **http://localhost:8000**  
Interactive docs: **http://localhost:8000/docs**

### 3. Run backend (hot-reload)

```bash
npm run dev:backend
```

### 4. Run mobile app

```bash
npm run dev:mobile
# Press i → iOS simulator | a → Android emulator | w → Web
```

## Development Workflow

### Running tests

```bash
# Backend
cd apps/backend && uv run pytest -v

# Mobile
cd apps/mobile && npm test
```

### Linting

```bash
npm run lint        # Runs turbo lint across all workspaces
npm run format      # Prettier format everything
```

### Git conventions

Commits follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(backend): add weather ingestion worker
fix(mobile): correct CAP alert banner dismiss logic
docs: update API endpoint table in README
```

Husky hooks enforce this on every `git commit`.

## Team

| Role | Owns |
|------|------|
| **Data Engineer (DE)** | Backend, data workers, PostgreSQL, Redis, CI/CD, Docker |
| **Data Scientist (DS)** | Mobile app, UI/UX, ML models, data visualization |

## Phase Roadmap

| Phase | Scope | Target |
|-------|-------|--------|
| **0** ✅ | Foundation: monorepo, CI, Docker, Expo scaffold, design system | Week 1–2 |
| **1** | Dashboard + weather alerts | Week 3–6 |
| **2** | Astro-Planner + Bio/Agri Hub + ML models | Week 7–12 |
| 🚀 | **Soft launch (Play Store + App Store)** | Week 13 |
| **3** | Space weather + interactive radar map | Week 14–18 |
| **4** | Settings + IoT webhooks + SMS fallback | Week 19–22 |
| **5** | Polish, performance audit, production hardening | Week 23–26 |

## Data Sources

All free-tier by design:

| Domain | Primary | Fallback |
|--------|---------|----------|
| Weather | IMD API | Open-Meteo (free, no key) |
| AQI | CPCB National AQI | OpenAQ |
| Space weather | NOAA SWPC | NASA DONKI |
| Celestial | Astronomy API | USNO |
| Disaster alerts | NDMA SACHET | Google Public Alerts |
| Pollen | Google Pollen API | — |
| Satellite tracking | CelesTrak | ISRO Bhuvan |
