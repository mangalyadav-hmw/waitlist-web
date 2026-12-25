# Run waitlist-web with Docker

The container serves the built SPA on port **80** and proxies **`/api/`** to Connect (default: Connect on the host at port **3000**).

## Prerequisites

- Docker Engine and Docker Compose v2 on the server
- **Connect** running and reachable (recommended: listening on `127.0.0.1:3000` on the same machine)

### Run Connect on this EC2 (waitlist API)

```bash
cd ~/waitlist-web
git pull
chmod +x deploy/setup-connect-waitlist-ec2.sh
echo "$GITHUB_TOKEN" | docker login ghcr.io -u YOUR_GITHUB_USER --password-stdin
./deploy/setup-connect-waitlist-ec2.sh
docker compose up -d
```

### Waitlist **502** on `/api` but Connect works on `:3000`

Connect is published as **`127.0.0.1:3000`** (host loopback only). The waitlist container must proxy to **`connect-api:3000`** on network `connect-waitlist-ec2_default`, not `host.docker.internal`.

```bash
# Start Connect stack first, then recreate waitlist (after git pull):
docker compose -f deploy/docker-compose.connect-waitlist.yml --env-file deploy/connect.env up -d
docker compose up -d --force-recreate
curl -sS http://127.0.0.1/api/v1/public/waitlist/config | head -c 120
```

**whibe.in on HTTPS** may use **host nginx** (`/etc/nginx`) on port 443 → `127.0.0.1:3000` (works). **HTTP** on port 80 hits the **waitlist Docker** container — fix above required.

### Connect not ready (`curl: (56)` or waitlist **502**)

```bash
cd ~/waitlist-web
docker compose -f deploy/docker-compose.connect-waitlist.yml --env-file deploy/connect.env ps
docker compose -f deploy/docker-compose.connect-waitlist.yml --env-file deploy/connect.env logs connect-api --tail 100
free -h && df -h
```

Typical causes on a **small EC2** (~1 GB RAM, **8 GB** disk):

- **Disk full (`df` shows 100% on `/`)** — Redis logs `No space left on device`; Postgres/Redis healthchecks fail; `/api/v1/public/waitlist/config` returns **500**. On whibe.in this often comes from an oversized **Mongo** container JSON log under `/var/lib/docker/containers/`. Quick fix on the server:

  ```bash
  cd ~/waitlist-web
  bash deploy/repair-whibe-api.sh
  ```

  Longer term: grow the EBS volume (≥20 GB recommended), enable Docker log rotation (`/etc/docker/daemon.json` — the repair script does this once), and avoid `docker build` on the instance (pull prebuilt images only).

- **OOM** — NestJS + Postgres + Redis + Mongo exceeds memory on **~1 GB** instances. Add **2 GB swap** or use a larger instance.
- **`ConversationModel` / Mongoose boot error** — the bundled Connect image needs **MongoDB** (compose stack includes it). `git pull` and `docker compose -f deploy/docker-compose.connect-waitlist.yml --env-file deploy/connect.env up -d`.
- **Invalid `deploy/connect.env`** — `APP_URL` / `CORS_ORIGINS` still contain `YOUR_PUBLIC_IP`. Set your public IP (`curl -s https://api.ipify.org`) and recreate the API container.
- **Prisma migrate** errors — shown at the top of `connect-api` logs; fix DB URL/password, then `docker compose ... up -d --force-recreate connect-api`.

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

# Where waitlist nginx proxies /api/ (default: Connect service on shared Docker network)
CONNECT_UPSTREAM=connect-api:3000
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