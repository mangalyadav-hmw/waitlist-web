# Nginx: waitlist + Connect on one server

## Symptom: browser shows `{"success":false,"message":"Cannot GET /"}` on https://whibe.in

Connect is answering `/` instead of the waitlist SPA. Usually the **HTTPS** nginx `server` block has `location / { proxy_pass http://127.0.0.1:3000; }` (Connect’s default), or certbot was run on the wrong site.

**Fix** (on the EC2 instance, after `dist/` is in `/var/www/whibe-waitlist`):

```bash
cd ~/whibe/waitlist-web
git pull origin main
bash deploy/server-update.sh   # rebuild + applies nginx via apply-nginx-whibe.sh
# or only nginx:
sudo bash deploy/apply-nginx-whibe.sh
curl -sI https://whibe.in/ | head -3    # expect text/html
curl -s https://whibe.in/api/v1/public/waitlist/config | head -c 80   # expect JSON
```

If a warning names another file under `sites-enabled/` (e.g. Connect’s full-proxy config), disable that site for `whibe.in` or remove `whibe.in` from its `server_name`.

## Symptom

- `nginx -t` fails: **duplicate default server** for `0.0.0.0:80`
- `curl http://127.0.0.1/api/v1/public/waitlist/config` returns **HTML** (`<!doctype html>`)
- Browser: **Invalid response from server** (SPA `index.html` instead of JSON)

Cause: reload never applied, so there is no `location /api/` proxy to Connect `:3000`.

## If `whibe.in` is already enabled (your case)

Do **not** enable `nginx-waitlist-api-proxy.conf` (it also uses `default_server`).

```bash
cd ~/whibe/waitlist-web
git pull origin main

# One site: whibe.in config includes /api → Connect
sudo rm -f /etc/nginx/sites-enabled/waitlist
sudo cp deploy/nginx-whibe.in.conf /etc/nginx/sites-available/whibe.in
```

Edit `server_name` if your public IP is not `16.4.9.151`:

```bash
sudo sed -i 's/server_name .*/server_name whibe.in www.whibe.in YOUR_PUBLIC_IP;/' /etc/nginx/sites-available/whibe.in
```

If `whibe.in` still has `default_server` on `listen 80`, keep **only one** `default_server` on port 80 (remove it from other files under `sites-enabled/`).

```bash
sudo nginx -t && sudo systemctl reload nginx
curl -sS http://127.0.0.1/api/v1/public/waitlist/config | head -c 120
```

Expect JSON starting with `{"success":true`.

## IP-only (no whibe.in site)

```bash
sudo rm -f /etc/nginx/sites-enabled/whibe.in
sudo cp deploy/nginx-waitlist-api-proxy.conf /etc/nginx/sites-available/waitlist
sudo ln -sf /etc/nginx/sites-available/waitlist /etc/nginx/sites-enabled/waitlist
sudo nginx -t && sudo systemctl reload nginx
```

Connect must be listening on `127.0.0.1:3000`:

```bash
curl -sS http://127.0.0.1:3000/api/v1/public/waitlist/config | head -c 80
```