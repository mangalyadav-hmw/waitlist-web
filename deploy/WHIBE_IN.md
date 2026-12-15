# Deploy waitlist to **whibe.in** (Ubuntu EC2)

The waitlist is a **static Vite build** (`dist/`). The API stays on **Connect** at `https://api.huemanntech.com/api/v1` (configured in `.env.production`).

## 1. DNS (Route 53 or your registrar)

Create **A records** for both names pointing to the instance **public** IP (not `172.31.x.x`):

| Host | Type | Value |
|------|------|--------|
| `whibe.in` | A | `<EC2 public IPv4>` |
| `www.whibe.in` | A | same |

In AWS: EC2 → instance → **Associate Elastic IP** if you do not have a stable public IP.

## 2. Security group

Allow inbound: **22** (SSH), **80** (HTTP), **443** (HTTPS).

## 3. Connect API (CORS) — required for signups

Add waitlist origins to production Connect `CORS_ORIGINS`, then redeploy API:

```text
https://whibe.in,https://www.whibe.in
```

Updated in `connect/k8s/config.env` and `.env.deploy.example` in this monorepo. Without this, the browser blocks `POST /public/waitlist`.

## 4. First-time server setup (SSH in as `ubuntu`)

From your laptop (replace `PUBLIC_IP`):

```bash
scp -r e:/Projects/waitlist-web/deploy ubuntu@PUBLIC_IP:~/whibe-waitlist-deploy
ssh ubuntu@PUBLIC_IP
chmod +x ~/whibe-waitlist-deploy/server-bootstrap.sh
~/whibe-waitlist-deploy/server-bootstrap.sh
```

## 5. Publish the site (from your laptop)

```bash
cd e:/Projects/waitlist-web
chmod +x deploy/publish.sh
./deploy/publish.sh ubuntu@PUBLIC_IP
```

## 6. HTTPS

On the server (after DNS propagates):

```bash
sudo certbot --nginx -d whibe.in -d www.whibe.in --redirect
```

## 7. Verify

```bash
curl -sI https://whibe.in/ | head -5
curl -s https://api.huemanntech.com/api/v1/public/waitlist/config | head -c 200
```

Open https://whibe.in — countdown, features, and waitlist form should load; submit a test number.

## Updates

Re-run only:

```bash
./deploy/publish.sh ubuntu@PUBLIC_IP
```