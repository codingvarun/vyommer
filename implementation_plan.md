# Environment App — Implementation Plan

## Overview

**AstroEnv** (working title) is a hyper-local, offline-first mobile application serving four niche but high-value user segments in India: astrophotographers, farmers, travelers/coastal communities, and smart-home enthusiasts. It fuses meteorological, celestial, space-weather, agricultural, and disaster-alert data into a single premium interface.

This plan structures the build into **5 tightly scoped phases**, each independently testable and shippable. We go broad-then-deep: nail the foundation before layering on exotic features like AR and IoT automation.

---

## Locked-In Decisions

| Decision | Choice | Rationale |
|---|---|---|
| **Platform** | Expo (React Native) | Best ecosystem for maps, offline sync, OTA updates. JS is accessible for both team members. |
| **Team** | 2 devs — Data Engineer (**DE**) + Data Scientist (**DS**) | Parallel workstreams: DE owns backend/infra, DS owns mobile/ML. |
| **AR** | Deferred to post-launch | High time cost, steep 3D learning curve, not a v1 differentiator. |
| **Monetization** | Deferred | Design user system to be extensible for premium tiers later. No auth required for MVP. |
| **IMD API** | Best-effort enrichment | Open-Meteo is the free, reliable backbone. IMD is layered on when/if credentials are obtained. |

> [!TIP]
> **Budget: ~₹0 during development, ~₹12,000–20,000/year after launch** (store fees + small VPS). All APIs are free-tier by design.

## Team Roles & Strengths

| | Data Engineer (DE) — You | Data Scientist (DS) — Partner |
|---|---|---|
| **Core domain** | Python, ETL, databases, infra, pipelines | ML/stats, data analysis, some web dev |
| **Owns** | Backend (FastAPI), data workers, PostgreSQL/PostGIS, Redis, CI/CD, Docker | Mobile app (Expo/React Native), UI/UX, ML models, data visualization |
| **Learns** | React Native basics (for code review & shared types) | Expo ecosystem, mobile deployment |
| **Shared** | API contract design, data object schemas, testing, code review |

> [!IMPORTANT]
> The split is clean: **DE builds the pipeline that produces data, DS builds the app that consumes it.** The API contract (shared Pydantic/TypeScript schemas) is the handshake between the two workstreams.

---

## Proposed Changes

### Phase 0 — Project Foundation & CI/CD *(Week 1–2)*

**Goal:** Repository, toolchain, CI, and shared design system ready. No features yet.

| Task | Owner |
|---|---|
| Monorepo setup, CI/CD, Docker compose | **DE** |
| Expo project scaffold, design system, navigation shell | **DS** |
| Shared data schemas (Pydantic + TypeScript types) | **Both** |

#### [NEW] `/` (Root) — **DE leads**
- Initialize monorepo with **Turborepo** containing:
  - `apps/mobile` — React Native (Expo SDK 52+) app
  - `apps/backend` — Python FastAPI service
  - `packages/shared-types` — TypeScript/Python Pydantic schema definitions (single source of truth for all data objects)
- Git hooks (Husky + lint-staged) + Conventional Commits enforced
- GitHub Actions CI pipeline: lint → unit tests → build check on every PR

#### [NEW] `apps/backend/` — **DE**
- FastAPI skeleton with health-check endpoint `/health`
- Docker + docker-compose for local development (Postgres + PostGIS + Redis)
- Alembic for database migrations
- `.env`-based config (via `pydantic-settings`)

#### [NEW] `apps/mobile/` — **DS**
- `npx create-expo-app@latest ./` with TypeScript template
- Design system tokens: color palette, typography (using Google Fonts — **Space Grotesk** for headings, **Inter** for body), spacing scale, dark-mode first
- Navigation shell (Expo Router — file-based routing, bottom tab bar with 4 tabs for MVP: Dashboard, Astro-Planner, Bio/Agri Hub, Settings)
- Shared `useLocation` hook with graceful permission fallback
- **Learning checkpoint**: DS completes Expo tutorial + builds a "hello weather" mock screen; DE reviews React Native basics for code review capability

**Testing milestone:** Health check passes, navigation renders on simulator, design tokens render correctly on dark + light mode.

---

### Phase 1 — Core Weather Dashboard & Alerts *(Week 3–6)*

**Goal:** A real, live, useful MVP. Users can open the app and see hyper-local weather + active disaster alerts for their location.

| Task | Owner |
|---|---|
| Weather & CAP ingestion workers, API endpoints | **DE** |
| Dashboard screen, offline sync layer | **DS** |
| API contract & integration testing | **Both** |

#### Backend — **DE**
- **Weather ingestion worker** (Celery + Redis beat scheduler):
  - Primary backbone: **Open-Meteo** (free, no API key, 7-day hourly with 200+ variables including cloud layers, soil moisture, UV, solar radiation)
  - Enrichment: IMD JSON feed (best-effort, when credentials obtained)
  - Fallback chain: Open-Meteo → Visual Crossing free tier → cached last-known
- Normalize raw responses into `WeatherForecast` Pydantic model
- Store to PostgreSQL, cache hot queries in Redis (TTL: 10 min)
- BFF-style composed endpoint: `GET /screen/dashboard?lat={}&lon={}` (returns everything the Dashboard screen needs in one call)

- **CAP Alert ingestion worker**:
  - Parse NDMA SACHET RSS/CAP 1.2 XML feed
  - Transform into `CAPAlert` GeoJSON objects
  - PostGIS polygon intersection query
  - Google Public Alerts as fallback/global supplement

#### Mobile — **DS**
- **Dashboard screen** (Home tab):
  - Animated current conditions card (temperature, feels-like, condition icon)
  - Traffic-light suitability strip: Stargazing / Farming / Travel (🔴🟡🟢) — derived from cloud cover, precipitation, wind, visibility thresholds
  - Active CAP alert banner (dismissible, color-coded by severity)
  - 24-hour hourly scroll strip with precipitation probability bars
  - 7-day daily forecast cards

- **Offline-first sync layer**:
  - SQLite via `expo-sqlite`
  - Background sync manager: polls BFF endpoints every 15 min when online
  - Stale-data indicator ("Last updated 2h ago") when offline

**Testing milestone:**
- Unit tests: fallback chain logic, CAP XML parser, WeatherForecast normalization (DE)
- Component tests: Dashboard renders correctly with mock data (DS)
- Integration test: mock external APIs → assert correct DB records created → mobile fetches and displays (Both)
- E2E: App launches offline → shows cached data → goes online → syncs → UI updates

---

### Phase 2 — Astro-Planner & Bio/Agri Hub *(Week 7–12)*

**Goal:** Deep-value screens for the two most specialized user segments. **This is where the Data Scientist's skills shine.**

| Task | Owner |
|---|---|
| Celestial + Bio/Agri data workers, seeing estimation pipeline | **DE** |
| ML-powered seeing prediction model, crop advisory model | **DS** (model) + **DE** (serving) |
| Astro-Planner + Bio/Agri Hub screens, data visualizations | **DS** |
| BFF endpoints for both screens | **DE** |

#### Backend — **DE**
- **Celestial events worker**:
  - Astronomy API (primary) + USNO API (fallback) for ephemeris data
  - Compute: sunrise/sunset, moonrise/moonset, moon phase + illumination %, planetary positions
  - Generate `CelestialEvent` objects at daily granularity per saved location
  - Pre-compute and cache 7-day look-ahead on user location registration

- **Atmospheric seeing estimation pipeline**:
  - Ingest features: high/mid/low cloud layers, jet stream data (Open-Meteo), humidity, temperature differential, wind shear
  - **v1**: Weighted composite score → map to Antoniadi scale (I–V)
  - **v2 (DS builds model)**: Train a LightGBM/XGBoost model on historical seeing reports (Clear Sky Chart data) using weather features as inputs → deploy as ONNX model served via FastAPI
  - Transparency score from precipitable water vapor (PWV)

- **Bio/Agri worker**:
  - AQI: CPCB National AQI API (India, primary) + OpenAQ (global fallback)
  - Pollen: Google Pollen API (daily forecasts, 5-day)
  - UV Index: computed from Open-Meteo solar radiation data
  - Soil moisture: Open-Meteo soil variables (free, no key needed)
  - Crop advisories: **DS builds a decision-tree model** matching crop type + growth stage + multi-day forecast features → advisory category + confidence score. Start with a rules-based MVP, graduate to trained model as labeled data accumulates.

- BFF endpoints: `GET /screen/astro-planner?lat={}&lon={}` and `GET /screen/bio-agri?lat={}&lon={}`

#### Mobile — **DS**
- **Astro-Planner screen**:
  - 7-day hourly data matrix (seeing, transparency, cloud %, moon illumination)
  - Colour-coded heatmap grid (like a "weather calendar" for photographers) — DS's data-viz chops are ideal here
  - Moon phase gauge + graph
  - ISS pass times widget (from CelesTrak n2yo or Heavens-Above API)
  - Bortle scale indicator based on light pollution map (Light Pollution Map tile overlay)
  - **"Best night this week" recommendation** — ML-derived from seeing + transparency + moon + cloud composite

- **Bio & Agri Hub screen**:
  - AQI gauge (ring meter) with PM2.5 / PM10 breakdown
  - 5-day pollen calendar (grass / tree / weed icons + severity bars)
  - UV exposure timeline with safe-exposure calculator (skin type input)
  - Crop advisory card with confidence indicator (user selects crop type in profile)
  - Location-aware water stress & irrigation advisory
  - **Trend sparklines** — 7-day AQI/UV/pollen mini-charts (DS data-viz strength)

**Testing milestone:**
- Unit: seeing score algorithm with known input cloud/wind combos (DE)
- Unit: crop advisory model accuracy on test split (DS)
- Component: heatmap grid + sparklines render correctly with mock data (DS)
- Integration: Celestial worker produces valid ephemeris JSON (DE)
- E2E: Astro-Planner screen loads populated data for a saved dark-sky location

---

### Phase 3 — Space Weather & Radar Map *(Week 14–18)*

**Goal:** The "wow" map experience + push notification pipeline.

| Task | Owner |
|---|---|
| Space weather + satellite tracking workers, push pipeline | **DE** |
| Interactive map screen, data visualizations, Kp gauge | **DS** |
| Anomaly detection on ingested data quality | **DS** (model) + **DE** (integration) |

#### Backend — **DE**
- **Space weather worker**:
  - NOAA SWPC: Kp-index (real-time + 3-day forecast), aurora probability maps
  - NASA DONKI: solar flare + CME event feed
  - Derive `SpaceWeatherAlert` objects; trigger push notification pipeline (Expo Notifications → FCM/APNs) for Kp > threshold

- **Satellite tracking**:
  - CelesTrak GP API: TLE data for ISS, Starlink, ISRO satellites
  - Server-side pass prediction using `sgp4` Python library
  - Serve `GET /satellite-passes?lat={}&lon={}&norad_id={}` endpoint

- **Data quality monitoring** (DS designs, DE integrates):
  - Anomaly detection on incoming weather/AQI data (sudden spikes, missing values, stale feeds)
  - Alert DE via Slack/Discord webhook when data source degrades
  - Auto-switch to fallback source on anomaly detection

#### Mobile — **DS**
- **Space Weather & Radar screen**:
  - Interactive map (MapLibre GL or Mapbox) with swappable layers:
    - NOAA GOES satellite weather radar (animated WMS tiles)
    - Aurora probability heatmap (NOAA ovation model)
    - Seismic activity overlay (USGS/NCS)
  - Solar flare notification feed card
  - Real-time Kp index gauge + 72-hour trend chart

**Testing milestone:**
- Unit: SGP4 pass prediction within 30s accuracy for ISS on known dates (DE)
- Unit: anomaly detection flags known bad data correctly (DS)
- Integration: NOAA Kp feed parsed correctly, push notification triggered at threshold (DE)
- E2E: User receives push notification for Kp storm → opens app → space weather screen

---

### Phase 4 — Settings, IoT Webhooks & SMS Fallback *(Week 19–22)*

**Goal:** Power-user control plane and offline resilience.

| Task | Owner |
|---|---|
| Webhook engine, SMS gateway, rule evaluation worker | **DE** |
| Settings screen UI, webhook builder, notification prefs | **DS** |

#### Backend — **DE**
- **Webhook automation engine**:
  - User defines rules: `IF condition THEN POST to webhook_url`
  - Conditions: rain probability > X%, AQI > threshold, Kp storm, CAP alert received
  - Worker evaluates rules on each data update cycle
  - Retry queue (Celery) for failed webhook deliveries
  - Pre-built Home Assistant + IFTTT integration templates

- **SMS Gateway integration**:
  - MSG91 (primary, India tier-1 routing) — critical alerts only
  - EasySendSMS (fallback)
  - Opt-in via Settings screen; user provides phone number
  - Send: CAP alert summary, Kp storm warning, extreme weather warning

#### Mobile — **DS**
- **Settings & Automations screen**:
  - Location manager (add/name multiple locations, drag to reorder)
  - Offline sync controls (sync frequency, max storage quota, WiFi-only toggle)
  - Battery conservation mode (disables background sync; manual refresh only)
  - SMS alert subscription + test-send
  - Webhook builder UI (condition picker → URL input → test fire)
  - Notification preferences per alert category

**Testing milestone:**
- Unit: Webhook rule evaluation engine with mock conditions (DE)
- Integration: Rule fires → webhook delivered → retry on failure (DE)
- Component: Settings screen state management + form validation (DS)
- E2E: User enables SMS → CAP alert ingested → SMS delivered (staging phone number)

---

### Phase 5 — Polish, Performance & Launch Prep *(Week 23–26)*

**Goal:** Production-ready. Zero obvious rough edges.

| Task | Owner |
|---|---|
| Security audit, rate limiting, infra hardening, monitoring | **DE** |
| Accessibility, performance profiling, store listing, UI polish | **DS** |
| Beta testing coordination | **Both** |

- App Store / Play Store listing assets + metadata (DS)
- Accessibility audit (WCAG AA for text contrast, screen reader labels) (DS)
- Performance profiling: JS thread budget, frame rate on maps (DS)
- Battery drain audit (background sync impact measurement) (DE)
- Crash reporting (Sentry + source maps) (DE)
- Analytics (PostHog — privacy-first, self-hostable) (DE)
- Rate-limit handling + graceful degradation for each external API (DE)
- End-to-end security review: API key rotation strategy, encrypted SQLite at rest (DE)
- ML model monitoring: seeing prediction accuracy vs Clear Sky Chart ground truth (DS)
- Beta TestFlight / Play Console internal track, 2-week soak (Both)

---

## Architecture Decisions & Upgrade Suggestions

### 1. 📡 Open-Meteo as the Free Tier Backbone *(Integrated into Phase 1)*
Open-Meteo is free, no API key, 7-day hourly forecasts with 200+ variables including cloud layers, solar radiation, soil moisture, and UV. This is our **always-on weather backbone** — zero API cost.

### 2. 🔔 Push Notification Architecture *(Phase 3)*
**Expo Notifications** wraps both FCM and APNs. Combine with a server-side **event-driven alert bus** (Redis Pub/Sub → push) so critical alerts (CAP, Kp storm) are near-real-time.

### 3. 🌐 BFF (Backend-for-Frontend) Pattern *(Phase 1)*
Pre-compose per-screen data payloads in a single request. Avoids the mobile client orchestrating 4–5 parallel API calls per screen — critical for low-bandwidth users.

### 4. 🗺️ Light Pollution Tiles *(Phase 2)*
Integrate the **Light Pollution Map** (lightpollutionmap.info) or NASA Black Marble tiles as a Bortle-scale overlay for the Astro-Planner. Unique differentiator.

### 5. 📊 ML-Powered Crop Advisory *(Phase 2)*
DS trains a decision-tree/LightGBM model on crop type + growth stage + multi-day weather features → advisory category + confidence score. Start with rules-based MVP, graduate to trained model as labeled data accumulates. The DS's skills make this a genuine competitive advantage over generic weather apps.

### 6. 🧠 "Best Night This Week" Recommendation *(Phase 2)*
DS builds a scoring model combining seeing, transparency, moon illumination, cloud probability, and light pollution into a single "stargazing quality" score. Surfaces the best upcoming night automatically — a killer feature for astrophotographers.

### 7. 🔍 Data Quality Anomaly Detection *(Phase 3)*
DS designs an anomaly detector (Isolation Forest or simple z-score) that monitors incoming data feeds for spikes, dropoffs, and staleness. Auto-triggers fallback sources and alerts the team. This turns a common failure mode (silent API degradation) into a self-healing system.

### 8. 🔐 Privacy by Design *(Phase 0)*
Store location data server-side only as a **geohash at 5km precision** (not exact coordinates). Exact coordinates computed on-device only.

### 9. 🪐 AR Sky Viewer *(Post-Launch, Phase 6+)*
Use **VisionCamera + Frame Processors + Three.js/WebGL** for a JS-native AR experience. No Unity dependency. Ship as a major update after gathering user feedback on v1.

---

## Remaining Open Questions

> [!NOTE]
> **Q1 — Working title:** "AstroEnv" is a placeholder. Do you have a name in mind? The brand name influences App Store SEO keywords.

> [!NOTE]
> **Q2 — Target regions:** India-first is clear from the TDD. Any specific states/regions to prioritize for initial dark-sky location datasets and agricultural crop types (e.g., Rajasthan for stargazing, Punjab for wheat)?

---

## Data Sources Summary

| Domain | Primary (India) | Fallback / Global |
|---|---|---|
| Meteorology | IMD API | Open-Meteo (free) → OpenWeatherMap → Visual Crossing |
| AQI | CPCB National AQI | OpenAQ API |
| Space Weather | — | NOAA SWPC + NASA DONKI |
| Celestial | — | Astronomy API + USNO |
| Satellite Tracking | ISRO Bhuvan (portal) | CelesTrak GP API |
| Disaster Alerts | NDMA SACHET | Google Public Alerts (CAP) |
| Oceanic / Seismic | INCOIS + NCS | USGS Earthquake API |
| Pollen | — | Google Pollen API |
| Light Pollution | — | NASA Black Marble / lightpollutionmap.info |
| Solar Radiation / UV | — | Open-Meteo solar variables |

---

## Verification Plan

### Automated Tests (per phase)
- **Backend**: `pytest` with `httpx.AsyncClient` for API integration tests; `pytest-mock` for external API mocking
- **Mobile**: Jest + React Native Testing Library for component units; Detox for E2E on simulators
- **Data workers**: Celery task tests with `pytest-celery` and Redis mock

### CI Gates
- All PRs must pass: lint (ruff + eslint), type-check, unit tests, build compilation
- Integration tests run on merge to `main`
- E2E tests run nightly against staging environment

### Manual Verification
- Physical device testing for GPS accuracy and push notifications (Phase 1)
- Physical device AR testing on iOS + Android (Phase 3) — simulators cannot test AR
- Network throttling tests (3G / offline) for background sync and offline UI states
- Real alert validation: subscribe to SACHET → trigger test alert → confirm end-to-end flow

---

## Phase Timeline Summary (2 Developers — Parallel Workstreams)

| Phase | Scope | DE Focus | DS Focus | Duration | Cumulative |
|---|---|---|---|---|---|
| 0 | Foundation | Monorepo, CI, Docker, backend | Expo scaffold, design system, nav | 2 weeks | Week 2 |
| 1 | Dashboard + Alerts | Weather + CAP workers, BFF | Dashboard screen, offline sync | 4 weeks | Week 6 |
| 2 | Astro + Bio/Agri | Celestial + bio workers, seeing pipeline | Astro-Planner + Bio/Agri screens, ML models | 5–6 weeks | Week 12 |
| **Soft Launch** 🚀 | **Publish v1** | **Infra hardening** | **Store listing** | **1 week** | **Week 13** |
| 3 | Space Weather + Map | Space weather + satellite workers, anomaly detection | Map screen, Kp gauge, visualizations | 4–5 weeks | Week 18 |
| 4 | Settings + IoT | Webhook engine, SMS gateway | Settings UI, webhook builder | 3–4 weeks | Week 22 |
| 5 | Polish + Launch | Security, monitoring, rate limits | Accessibility, performance, UI polish | 3–4 weeks | Week 26 |
| **Total** | | | | **~6 months** | |

> [!TIP]
> **Soft launch after Phase 2 (Week 13)** — That's ~3 months in. Phases 0–2 produce a fully standalone, useful app with ML-powered features. Ship it, gather real user feedback, then let Phase 3–5 priorities be shaped by actual users.

> [!NOTE]
> **Parallelization is the key speedup.** The DE→DS handoff point is the API contract (Pydantic schemas). Once schemas are agreed in Phase 0, both can work independently with mock data, then integrate.

## Budget Summary

| Category | Development Phase | After Launch (Year 1) |
|---|---|---|
| API costs | ₹0 (all free tiers) | ₹0 (scales to ~1,000 users on free tiers) |
| Hosting | ₹0 (free tiers) | ₹600–1,000/mo (small VPS) |
| Apple Developer | — | ₹8,700/year |
| Google Play | — | ₹2,100 one-time |
| AI Assistant | ₹0 (Gemini Pro covered) | — |
| **Total** | **₹0** | **~₹15,000–20,000/year** |
