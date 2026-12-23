# HUKUM 2: Jailer 2 — Remote Agent Handbook

This repository contains two halves deployed together to `kash-sh-vm`:
1. **Frontend:** 5-Act 3D Superstar Rajinikanth (*Jailer 2*) Three.js game (`src/`) built to `dist/` (`base: '/hukum2/'`) → `/var/www/kash.sh/hukum2/`.
2. **Backend:** Express + PostgreSQL API (`server/src/`) compiled to `dist/server/` → `/opt/hukum2/server/` (`ExecStart=/usr/bin/node /opt/hukum2/server/index.js`, port `5001`, systemd unit `hukum2-api`).

## Shared kash.sh Services Hosted Here
- **Auth:** `/api/auth/register`, `/login`, `/me`, `/forgot-password`, `/reset-password` (shared across HUKUM 2, Stocks, Mortgage, Timer via `localStorage.hukum2_token`).
- **Analytics:** `/api/analytics/track`, `/public-stats`, `/summary` (`ANALYTICS_ADMIN_KEY`-protected, also surfaces pending password reset queue when SMTP isn't configured).
- **Schema (`server/src/schema.sql`):** Canonical PostgreSQL schema for ALL apps (`profiles`, `level_progress`, `player_unlocks`, `site_events`, `password_reset_tokens`, `api_keys`, `api_audit_logs`). Note `profiles.id` is `VARCHAR(64)` — always use `VARCHAR(64)` for foreign keys referencing `profiles(id)`.

## Deployment
- **Auto-deploys on `git push origin main`** via `.github/workflows/deploy.yml`, preserving `/opt/hukum2/.env`, running `npm ci --omit=dev`, applying `schema.sql`, ensuring `hukum2_user` owns all `public` tables/sequences, restarting `hukum2-api`, and checking `https://kash.sh/hukum2/api/health`.
- Validate locally before pushing: `npm run build` (runs both `client:build` and `server:build`).
- Keep auth modal copy stating signup is only to thwart bots and keep the site humans-only, free with zero ads/donations.
