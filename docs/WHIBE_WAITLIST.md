# Whibe waitlist website

## Architecture

- **waitlist-web** (this repo): React + Vite marketing site
- **Connect** (`../connect`): NestJS API, PostgreSQL `waitlist_registrations` table

## Local development

1. Start Connect (Postgres + Redis) and apply migrations:

   ```bash
   cd ../connect
   pnpm prisma:migrate:deploy   # or prisma migrate dev
   pnpm start:dev
   ```

2. Configure Connect env (see `.env.example` → Whibe waitlist section):

   - `WHIBE_WAITLIST_LAUNCH_AT` — ISO-8601 launch instant (default: **1 Feb 2027, 10:00** `+05:30`)
   - `CORS_ORIGINS` — include the Vite dev origin (e.g. `http://localhost:5173`)

3. Run the website (Vite proxies `/api` → `localhost:3000`):

   ```bash
   cd ../waitlist-web
   cp .env.example .env.development
   npm install
   npm run dev
   ```

   Keep **Connect** running (`pnpm start:prod` or `pnpm start:dev` with enough Node heap). If `nest start --watch` runs out of memory, use `NODE_OPTIONS=--max-old-space-size=8192 pnpm exec nest build && pnpm start:prod`.

   To run the site without Connect, set `VITE_USE_WAITLIST_JSON=true` in `.env.development` and restart Vite. Config, stats, and join then come from `src/data/waitlist.json`. Set the flag to `false` to use the live API again.

## API

| Method | Path | Auth |
|--------|------|------|
| GET | `/api/v1/public/waitlist/config` | Public |
| POST | `/api/v1/public/waitlist` | Public (rate limited, CSRF exempt) |

Countdown uses `serverTimeUtc` from the config endpoint so the timer is not tied to the visitor's device clock alone.

## Production

- Copy `.env.production.example` → `.env.production` before `npm run build`. Default **`VITE_API_BASE_URL=/api/v1`** — nginx on the waitlist host proxies `/api` to Connect on `127.0.0.1:3000` (see `deploy/nginx-waitlist-api-proxy.conf` or `deploy/nginx-whibe.in.conf`).
- Connect on that host: `WHIBE_WAITLIST_LAUNCH_AT`, `WHIBE_WAITLIST_*` flags. CORS is only required if the browser calls Connect on a **different origin** than the waitlist site.
- Build: `npm run build` — host `dist/` with SPA fallback to `index.html`.
- **whibe.in on Ubuntu EC2:** step-by-step in [deploy/WHIBE_IN.md](../deploy/WHIBE_IN.md).
- Launch SMS: export CSV from **Whibe Admin → Waitlist** (`mobile_number` column is E.164).
- Documented OpenAPI: Connect Swagger at `/api/docs` when enabled.

## Admin overrides (optional)

Insert or update `system_settings` key `whibe.waitlist_config` (JSON) to override launch time, registration toggle, or hero copy without redeploying the API. Environment variables remain the default source of truth.