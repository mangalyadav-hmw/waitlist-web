# Server setup via Git clone

Repo: `https://github.com/mangalyadav-hmw/waitlist-web.git` (private)

## A. Authenticate git on the server (pick one)

### Option 1 — Personal access token (quickest)

1. GitHub → Settings → Developer settings → Personal access tokens → generate **classic** token with `repo` scope.
2. On the server:

```bash
export GITHUB_TOKEN=ghp_PASTE_YOUR_TOKEN_HERE
```

### Option 2 — SSH deploy key

```bash
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_github -N ""
cat ~/.ssh/id_ed25519_github.pub
```

Add the public key in GitHub → repo → Settings → Deploy keys → **Read-only**.

```bash
export GIT_SSH_COMMAND="ssh -i ~/.ssh/id_ed25519_github -o IdentitiesOnly=yes"
git clone git@github.com:mangalyadav-hmw/waitlist-web.git ~/waitlist-web
```

## B. One-shot setup (on Ubuntu as `ubuntu`)

With `GITHUB_TOKEN` set:

```bash
git clone https://${GITHUB_TOKEN}@github.com/mangalyadav-hmw/waitlist-web.git ~/waitlist-web
cd ~/waitlist-web
chmod +x deploy/server-clone-setup.sh
./deploy/server-clone-setup.sh
```

Or without cloning first (script clones for you):

```bash
export GITHUB_TOKEN=ghp_xxxx
curl -fsSL "https://${GITHUB_TOKEN}@raw.githubusercontent.com/mangalyadav-hmw/waitlist-web/main/deploy/server-clone-setup.sh" -o /tmp/setup.sh
# Prefer cloning the full repo instead — raw may not work for private repos.
```

**Recommended:** clone the full repo, then run `server-clone-setup.sh`.

## C. HTTPS

After DNS points to this server:

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d whibe.in -d www.whibe.in --redirect
```

## D. Updates

```bash
cd ~/waitlist-web && ./deploy/server-update.sh
```

## E. Check

```bash
curl -sI http://127.0.0.1/ -H 'Host: whibe.in' | head -3
curl -s https://api.huemanntech.com/api/v1/public/waitlist/config | head -c 120
```