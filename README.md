# Whibe waitlist website

Premium launch waitlist for **Whibe**, built with React + Vite. Registrations are stored in the [Connect](../connect) backend (`waitlist_registrations`).

See [docs/WHIBE_WAITLIST.md](docs/WHIBE_WAITLIST.md) for setup, API, and deployment.

**Docker (EC2 / server):** [deploy/DOCKER.md](deploy/DOCKER.md) — `docker compose up -d --build`.

```bash
npm install
cp .env.example .env.development
npm run dev
```