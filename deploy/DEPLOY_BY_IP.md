# Waitlist on a public IP (same server as Connect)

**Goal:** the waitlist site calls **Connect** at `/api/v1/...` on the same host; nginx proxies that to `http://127.0.0.1:3000`.

## Why you see “Unable to reach the API”

The waitlist is a **static** Vite build. API calls run in **your browser**, not on the Ubuntu server.

Common causes when you open `http://YOUR_PUBLIC_IP/`:

1. **Wrong API URL baked into the JS** — Default dev URL is `http://localhost:3000` (your laptop, not the server). The clone script defaults to `https://api.huemanntech.com`, which does **not** allow `http://YOUR_PUBLIC_IP` in CORS, so the browser blocks the response even though Connect on the server is fine.
2. **CORS** — If the frontend calls `http://IP:3000` or another host, Connect must list `http://YOUR_PUBLIC_IP` in `CORS_ORIGINS` and be restarted.

Connect listening on port 3000 on the server is **not enough** unless the built site points at an API URL the browser can use **with** a matching CORS policy (or same-origin via nginx proxy).

## Recommended fix (same server): nginx + relative API URL

1. **Proxy `/api` to Connect** (on the server):

   If **`whibe.in` is already in `sites-enabled`**, do **not** enable `waitlist-api-proxy` (duplicate `default_server`). Use **[NGINX.md](./NGINX.md)** — update `nginx-whibe.in.conf` and remove `sites-enabled/waitlist`.

   IP-only:

   ```bash
   cd ~/whibe/waitlist-web   # or ~/waitlist-web
   sudo rm -f /etc/nginx/sites-enabled/whibe.in
   sudo cp deploy/nginx-waitlist-api-proxy.conf /etc/nginx/sites-available/waitlist
   sudo ln -sf /etc/nginx/sites-available/waitlist /etc/nginx/sites-enabled/waitlist
   sudo nginx -t && sudo systemctl reload nginx
   ```

2. **Point the build at same-origin API** (rebuild required — Vite embeds env at build time):

   ```bash
   cat > .env.production <<'EOF'
   VITE_API_BASE_URL=/api/v1
   VITE_PRIVACY_POLICY_URL=https://whibe.com/privacy
   VITE_TERMS_URL=https://whibe.com/terms
   EOF
   npm ci
   npm run build
   sudo rsync -a --delete dist/ /var/www/whibe-waitlist/
   ```

3. Hard-refresh the page (`Ctrl+Shift+R`).

Verify:

```bash
curl -sS http://127.0.0.1/api/v1/public/waitlist/config | head -c 120
```

## Alternative: direct port 3000 + CORS

```bash
# waitlist-web/.env.production
VITE_API_BASE_URL=http://YOUR_PUBLIC_IP:3000/api/v1
```

In **connect** `.env`:

```env
CORS_ORIGINS=...,http://YOUR_PUBLIC_IP
```

Rebuild the waitlist and restart Connect. Ensure the cloud security group allows inbound **3000** if you use this path.