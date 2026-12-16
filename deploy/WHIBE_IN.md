# Deploy waitlist to **whibe.in** (Ubuntu EC2)

The waitlist is a **static Vite build** (`dist/`). By default it calls **Connect on the same EC2 instance** at `/api/v1` (nginx proxies to `127.0.0.1:3000`; see `.env.production.example`).

## 1. DNS (Route 53 or your registrar)

Create **A records** for both names pointing to the instance **public** IP (not `172.31.x.x`):

| Host | Type | Value |
|------|------|--------|
| `whibe.in` | A | `<EC2 public IPv4>` |
| `www.whibe.in` | A | same |

In AWS: EC2 → instance → **Associate Elastic IP** if you do not have a stable public IP.

## 2. Security group

Allow inbound: **22** (SSH), **80** (HTTP), **443** (HTTPS).

## 3. Connect API on the instance

Run Connect on **port 3000** on this server (`pnpm start:prod` or your process manager). Nginx forwards `/api/*` to Connect, so the browser uses same-origin `/api/v1` — **no CORS** needed for that layout.

If you instead point `VITE_API_BASE_URL` at a different host, add your waitlist origins to Connect `CORS_ORIGINS` (e.g. `https://whibe.in,https://www.whibe.in`).

## 4. Server setup from GitHub (recommended)

See **[SERVER_CLONE.md](./SERVER_CLONE.md)** — clone `waitlist-web` on the instance and run `deploy/server-clone-setup.sh`.

## 4b. Or publish from your laptop (no git on server)

```bash
cd e:/Projects/waitlist-web
./deploy/publish.sh ubuntu@YOUR_PUBLIC_IP
```

## 6. HTTPS

On the server (after DNS propagates):

```bash
sudo certbot --nginx -d whibe.in -d www.whibe.in --redirect
sudo bash deploy/apply-nginx-whibe.sh
```

If certbot was applied to a Connect-only vhost first, run `apply-nginx-whibe.sh` so HTTPS serves the SPA at `/` and only `/api/` hits Connect.

## 7. Verify

```bash
curl -sI https://whibe.in/ | head -5
curl -s https://whibe.in/api/v1/public/waitlist/config | head -c 200
```

Open https://whibe.in — countdown, features, and waitlist form should load; submit a test number.

## Updates

Re-run only:

```bash
./deploy/publish.sh ubuntu@PUBLIC_IP
```