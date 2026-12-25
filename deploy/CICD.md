# CI/CD for waitlist-web

A merge to `main` builds one Docker image, tags it with the Git commit, and deploys that same image to the existing EC2 host. The pipeline does not rebuild the app on the server.

This repository is the Vite/React waitlist site. Connect, Postgres, Redis, and Mongo stay on the separate Compose project `connect-waitlist-ec2`. The deploy script never calls that file, never runs migrations, and never deletes volumes.

Images go to GitHub Container Registry (`ghcr.io`), which this host already uses for Connect. Amazon ECR is not used.

There is no second staging server. Before the live container is replaced, the new image is started on `127.0.0.1:8090` and must pass health checks. That is the pre-traffic gate.

## What runs when

| Event | Workflow | Result |
| --- | --- | --- |
| Push to any branch | `CI` | Install, lint, typecheck, test, production build, Compose config, Docker image smoke test |
| Pull request from a fork | `CI` | Same checks. A pull request opened from this repository does not run a second time; the push already did |
| Push to `main` | `CI`, then `CD` | CI also pushes `ghcr.io/<repo>:<commit>` and moves the `:main` tag. CD deploys only the commit tag |
| CI on `main` fails | `CD` | CD stops before SSH. The server is not contacted |
| Manual run | `CD` | Deploys a commit that is already on `main` and already published by CI |

Workflow files:

- `.github/workflows/ci.yml`
- `.github/workflows/cd.yml`
- `deploy/ci/remote-deploy.sh` (runs on the server)

## One-time GitHub setup

Create a key pair used only for deploy. Do not commit the private key.

```bash
ssh-keygen -t ed25519 -f waitlist_deploy -N "" -C "waitlist-web-cd"
```

Append `waitlist_deploy.pub` to `~/.ssh/authorized_keys` for the Ubuntu user on the EC2 host. That user must be in the `docker` group and must have passwordless `sudo` (`sudo -n`), which the existing nginx scripts already assume.

In GitHub: Settings → Environments → `production`. Add these secrets there (repository secrets also work):

| Secret | Purpose |
| --- | --- |
| `SSH_HOST` | EC2 public IP or DNS name |
| `SSH_USER` | SSH user, usually `ubuntu` |
| `SSH_PRIVATE_KEY` | Contents of `waitlist_deploy` (the private file) |
| `SSH_KNOWN_HOSTS` | Optional. Output of `ssh-keyscan -p 22 <host>`. Without it, the first connection uses `accept-new` |
| `GHCR_PULL_TOKEN` | Optional. A PAT with `read:packages` if the image stays private. When unset, CD uses the job's `GITHUB_TOKEN` |

Variables (Settings → Secrets and variables → Actions → Variables):

| Variable | Default when unset | Purpose |
| --- | --- | --- |
| `SSH_PORT` | `22` | SSH port |
| `DEPLOY_APP_DIR` | `~/waitlist-web` | Clone that contains `docker-compose.yml` and the server `.env` |
| `PUBLIC_BASE_URL` | `https://whibe.in` | Checked after cutover. Set to `skip` to disable the public URL check |
| `WAITLIST_WEB_ROOT` | `/var/www/whibe-waitlist` | Host nginx document root. Set to `skip` if this host serves the site only from Docker |
| `GHCR_USERNAME` | repository owner | Registry login user |
| `VITE_API_BASE_URL` | `/api/v1` | Baked into the image at build time |
| `VITE_PRIVACY_POLICY_URL` | `https://whibe.com/privacy` | Baked into the image |
| `VITE_TERMS_URL` | `https://whibe.com/terms` | Baked into the image |

`VITE_*` values are public build arguments, not secrets. Connect secrets stay in `deploy/connect.env` on the server. The deploy does not write `.env` or `deploy/connect.env`.

Example:

```bash
gh secret set SSH_HOST --env production
gh secret set SSH_USER --env production
gh secret set SSH_PRIVATE_KEY --env production < waitlist_deploy
```

## Server prerequisites

The host is the Ubuntu EC2 box described in [DOCKER.md](./DOCKER.md) and [WHIBE_IN.md](./WHIBE_IN.md).

- Docker Engine and Compose v2.
- Repo cloned at `~/waitlist-web` (or `DEPLOY_APP_DIR`).
- Connect stack already running so the Docker network `connect-waitlist-ec2_default` exists.
- Waitlist `.env` on the server may set `CONNECT_UPSTREAM` and `WAITLIST_HTTP_PORT`. Leave those files in place.
- Host nginx for `https://whibe.in` serves `/var/www/whibe-waitlist`. Port 80 may be the waitlist container. CD updates both from the same image.
- The server architecture this pipeline builds for is `linux/amd64`.

Do not point `DEPLOY_APP_DIR` at a directory that is not the waitlist checkout.

## Deployment sequence

1. CI checks out the commit, runs `npm ci`, `npm run lint`, `npx tsc -b`, `npm test`, and `npm run build`.
2. CI runs `docker compose config` and builds the production image for `linux/amd64`.
3. CI starts the image and requires `/health` and `/version.json` to contain that commit SHA. A failed build or smoke test does not push an image and does not start CD.
4. On `main` only, CI pushes `ghcr.io/<owner>/waitlist-web:<sha>` and updates the moving `:main` tag. Deploys never use `:main`.
5. CD starts only after that CI run succeeds. It checks the commit is on `main`.
6. If `main` has moved to a newer commit, this run exits without SSH so an older queued deploy cannot overwrite a newer one.
7. CD SSHs to the server and runs `deploy/ci/remote-deploy.sh`.
8. The server pulls that exact image, checks the image label `org.opencontainers.image.revision`, and starts it as `waitlist-web-candidate` on `127.0.0.1:8090`.
9. The candidate must return `{"status":"ok","sha":"<commit>"}` from `/health` and a JSON body from `/api/v1/public/waitlist/config`. The config request is the database check: this site has no database client of its own, and Connect reads Postgres to serve that public endpoint.
10. Only after that does the script swap `/var/www/whibe-waitlist` (keeping the previous tree at `/var/www/whibe-waitlist.previous`) and recreate the `waitlist-web` service with `docker compose up -d --no-deps --no-build --force-recreate --wait`.
11. It checks the published container port, the web root, and `https://whibe.in/version.json` plus the public config URL.
12. The candidate container is removed. `docker image prune -f` removes dangling images only. The current and previous tagged images stay for rollback and for a reboot.

`restart: unless-stopped` on `waitlist-web` brings the same container back after a host reboot. Connect volumes are not part of this compose file.

Port 80 can only be held by one container, so the final handoff is a short recreate. The previous process keeps serving until the candidate is healthy. HTTPS is updated by moving the document root, which does not reload nginx and does not rewrite the TLS vhost. `deploy/apply-nginx-whibe.sh` is not run.

## Health checks and rollback

`/health` and `/version.json` are written into the image from `GIT_SHA`. They are not cached.

If a check fails before the web root or the live container changes, the script deletes the candidate and exits. The running release stays as it was. `ROLLBACK_STATUS=not_needed`.

If a check fails after that, the script puts the previous document root back and recreates `waitlist-web` from the image that was running before this attempt. It then waits for that container's health check. `ROLLBACK_STATUS=restored` or `failed`.

CD exits non-zero unless the log contains `DEPLOY_RESULT=success`. A skipped older commit is a successful workflow with `DEPLOY_RESULT=skipped`, and it does not change the server.

The server appends one line per attempt to `~/waitlist-web/.deploy-state/history.log`.

## Manual deploy

Actions → CD → Run workflow. Leave the SHA empty to deploy the current `main` tip (only if CI already pushed that image).

Or:

```bash
gh workflow run CD --ref main -f git_sha=<40-character-sha>
```

An explicit SHA can be an older commit on `main`. That is the manual rollback path. The image for that SHA must already exist in GHCR.

## Logs

- GitHub Actions logs and the job summary for `CI` and `CD`. Failed workflows notify the actor through GitHub's normal notification. No extra chat or email service is added.
- On the server: `~/waitlist-web/.deploy-state/history.log`
- Container logs: `cd ~/waitlist-web && docker compose logs --tail 100 waitlist-web`
- Connect is unchanged. Its logs stay `docker compose -f deploy/docker-compose.connect-waitlist.yml --env-file deploy/connect.env logs --tail 100 connect-api`

Confirm the live release:

```bash
curl -fsS https://whibe.in/version.json
curl -fsS https://whibe.in/api/v1/public/waitlist/config
curl -fsS http://127.0.0.1/health
```

The SHA in `/version.json` must match the CD commit.

## Branch protection

`main` is not protected yet. Turn on required checks after this workflow has run once on `main`, otherwise GitHub has no check names to require and merges would block.

Settings → Branches → Branch protection for `main`:

- Require a pull request before merging.
- Require status checks: `validate` and `docker`.

## Add an environment variable

Frontend values (`VITE_*`) are compiled into the image. Add them as Actions variables and as `ARG`/`ENV` in the `Dockerfile`, then merge to `main` so CI rebuilds. Changing them on the server without a new image does nothing.

Runtime proxy settings (`CONNECT_UPSTREAM`, `WAITLIST_HTTP_PORT`) belong in the server's `.env` next to `docker-compose.yml`. Edit that file on the server. Do not commit it. The next deploy keeps the file and reads `CONNECT_UPSTREAM` from it.

Connect settings belong in `deploy/connect.env` on the server. This pipeline does not read or replace that file. Schema changes for Postgres stay on the Connect release process. Do not add an automatic migration to this workflow. A waitlist release must keep working with the database the previous release used.

## Troubleshooting

| Symptom | What it means |
| --- | --- |
| CD summary says missing `SSH_HOST`, `SSH_USER`, or `SSH_PRIVATE_KEY` | CI may already have published the image. Add the secrets, then run CD manually. The server was not changed |
| `Docker network connect-waitlist-ec2_default is missing` | Start Connect first: `docker compose -f deploy/docker-compose.connect-waitlist.yml --env-file deploy/connect.env up -d` |
| Candidate `/health` failed | The image did not serve this commit. The live container was not replaced. Read the candidate logs in the Actions output |
| Candidate API check failed | Connect did not return JSON on `/api/v1/public/waitlist/config`. The live waitlist was left in place. Fix Connect before retrying |
| `sudo: a password is required` | The SSH user needs passwordless sudo for the web root swap |
| `Could not pull` / GHCR 403 | Open the package settings and make `waitlist-web` public, or set `GHCR_PULL_TOKEN` and `GHCR_USERNAME` |
| Public URL check failed | `https://whibe.in/version.json` did not match. The script tries the public URL, then the same URL resolved to `127.0.0.1`, then rolls back. Set `PUBLIC_BASE_URL=skip` only when this host is not `whibe.in` |
| Two merges close together | CD runs one deploy at a time. An older run sees that `main` moved and does not SSH |
| Host rebooted | Docker restarts `waitlist-web` and the Connect containers. Database volumes and `/var/www/whibe-waitlist` remain on disk |

Manual static publish (`deploy/server-update.sh`, `deploy/publish.sh`) still works and is not used by this pipeline.

## What is not proven yet

These files are in the repo, and the script's own checks pass locally. A production deploy has not run from GitHub Actions, because the `production` environment secrets are not in the workflow yet. Do not treat the pipeline as proven until one CD run prints `DEPLOY_RESULT=success` and `https://whibe.in/version.json` shows that commit.
