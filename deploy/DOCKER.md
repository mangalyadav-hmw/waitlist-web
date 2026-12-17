# Run waitlist-web with Docker

The container serves the built SPA on port **80** and proxies **`/api/`** to Connect (default: Connect on the host at port **3000**).

## Prerequisites

- Docker Engine and Docker Compose v2 on the server
- **Connect** running and reachable (recommended: listening on `127.0.0.1:3000` on the same machine)

## Quick start (Ubuntu / EC2)

From the repo root (e.g. `~/waitlist-web`):

```bash
docker compose up -d --build
```

Open `http://YOUR_PUBLIC_IP/` (ensure the security group allows inbound **80**).

Check API proxy from the server:

```bash
curl -sS http://127.0.0.1/api/v1/public/waitlist/config | head -c 120
```

## Configuration

Optional `.env` file next to `docker-compose.yml`:

```env
# Baked in at image build time — change requires rebuild
VITE_API_BASE_URL=/api/v1
VITE_PRIVACY_POLICY_URL=https://whibe.com/privacy
VITE_TERMS_URL=https://whibe.com/terms

# Published port (if 80 is taken by system nginx, use e.g. 8080:80)
WAITLIST_HTTP_PORT=80

# Where nginx inside the container proxies /api/ (host Connect default)
CONNECT_UPSTREAM=host.docker.internal:3000
```

After changing any `VITE_*` variable:

```bash
docker compose build --no-cache
docker compose up -d
```

## Connect on another host

If Connect is not on this machine, either:

1. Point the proxy at that host: `CONNECT_UPSTREAM=api.example.com:3000` (no rebuild), or  
2. Bake a full API URL into the frontend (rebuild required), e.g. `VITE_API_BASE_URL=https://api.example.com/api/v1`, and ensure Connect **CORS** includes your waitlist origin.

## Port 80 already in use

If system nginx is enabled, stop it or publish the container on another port:

```bash
WAITLIST_HTTP_PORT=8080 docker compose up -d --build
```

Then open `http://YOUR_PUBLIC_IP:8080/` and allow **8080** in the security group.

## Logs and lifecycle

```bash
docker compose logs -f waitlist-web
docker compose down
docker compose up -d --build   # redeploy after git pull
```