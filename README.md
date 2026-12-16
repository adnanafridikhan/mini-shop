# Mini Shop

A small online shop built to learn full-stack development.

Stack: React, Vite, TypeScript, Tailwind, Express, PostgreSQL, Prisma.
## Live demo

https://adnan-mini-shop-web.onrender.com

Hosted on Render's free plan (static website + Docker API + PostgreSQL), deployed from `render.yaml`.
Notes: the API sleeps after 15 minutes without visitors, so the first request can take about a minute.
The free database expires after about 30 days, so treat this as a demo.

## Run it on your computer

- Daily development: start the database with `docker compose up -d`, then run `npm run dev` in `server` and `client`.
- Production-like copy (Docker images, website on http://localhost:8080): `docker compose -f docker-compose.prod.yml --env-file .env.docker up -d --build`

## Tests

`npm test` inside `server` (102 tests, uses a separate `minishop_test` database) and inside `client` (18 tests).

## Load test results (k6, local Docker copy, December 2026)

Tested on one Windows PC with Docker Desktop (k6, API and database share the same CPU). The live Render site was **not** load tested.
Each virtual user registers and logs in once, then browses products, and places an order every 4th round. This is a registration-heavy, worst-case mix.

| Users | Before: req/s | Before: errors | Before: p95 / p99 | After: req/s | After: errors | After: p95 / p99 |
|---|---|---|---|---|---|---|
| 5 | 10.0 | 0% | 108 / 540 ms | 10.2 | 0% | 25 / 364 ms |
| 25 | 25.4 | 0% | 2,974 / 10,279 ms | 50.0 | 0% | 31 / 401 ms |
| 50 | 4.8 | 0% | 32,284 / 39,480 ms | 97.8 | 0% | 47 / 829 ms |
| 100 | 4.6 | 10.1% (timeouts) | 60,000 / 60,001 ms | 78.4 | 0% | 3,011 / 15,600 ms |

**Bottleneck:** password hashing. `bcryptjs` is plain JavaScript and froze the single Node.js thread (up to about 800 ms per batch), so even simple product requests waited behind it. The database stayed near 1% CPU.
**Fix:** switched to native `bcrypt` (same `$2b$` hashes, same 12 rounds), which hashes off the main thread. Existing accounts keep working.
**Still slow at 100 users:** register and login (p95 about 11 to 22 seconds in this worst-case test). The API uses all CPU cores for bcrypt cost 12. This is the price of strong password hashing. Options if it ever matters: fewer simultaneous sign-ups, more CPU, or a queue.
Raw results are in `loadtest/results/`.
