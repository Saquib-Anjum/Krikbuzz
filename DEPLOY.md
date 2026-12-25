# Always-on deployment

The target is one Linux host with Docker Compose, persistent local storage and HTTPS. Both Node processes and Redis run continuously. Use a separate hostname if the machine already hosts another project. The example uses `cricket.example.org` as a placeholder. Replace it everywhere.

## 1. Prepare a real repository

Review the source and the AI usage log. Keep genuine history and dates. If the extracted folder includes Git history, `git log --oneline` will show the build commits. If it is a source-only archive, initialize Git and record your own reviewed changes. Check `git status --short` and `git ls-files` before publishing. The example environment file belongs in Git. Your actual environment, keys, database and dependency folders do not.

For an existing **empty** GitHub repository under your account, run the following in the extracted project after your review. Replace the owner and name.

```sh
git remote add origin https://github.com/YOUR-ACCOUNT/krikbuzz-live.git
git push -u origin main
```

Set the repository public when ready. Check that the actual repository creation date and commit history satisfy the challenge rules. No commit timestamps are fabricated. If the required five days of history are missing, ask the organizer how it will be assessed.

## 2. Run two hubs

On the target host, choose a new folder and clone your reviewed repository. Use an always-on VM with a durable disk. Confirm adequate RAM and disk before sharing a small VM with other services.

```sh
git clone https://github.com/YOUR-ACCOUNT/krikbuzz-live.git
cd krikbuzz-live
cp .env.example .env
chmod 600 .env
nano .env
```

Set `GROQ_API_KEY`, the model, a unique admin email and a strong private admin password. Set `VAPID_SUBJECT` to a real mailto contact. For VAPID generation and preflight, run these commands with Node 24.8+ installed in the project directory.

```sh
npm ci
npm run vapid
npm run ai:check
docker compose config --quiet
docker compose up -d --build --wait
docker compose ps
curl -fsS http://127.0.0.1:3201/api/health
curl -fsS http://127.0.0.1:3202/api/health
npm run load -- http://127.0.0.1:3201,http://127.0.0.1:3202 50 10
```

Do not regenerate VAPID keys on a redeploy. The Compose file binds only loopback ports 3201 and 3202, isolates Redis from public ingress, and shares a named local volume. It overrides the local host, port, proxy and database path. Keep the Compose project name stable. Never run `docker compose down -v` against the live setup. It removes the named volume.

To operate with Docker alone, install dependencies in the container using the supplied Dockerfile. A first build needs no provider credentials. To mint keys without host Node, run `docker compose build app1`, then run the following from the project folder with an existing writable .env owned by your user.

```sh
docker compose run --rm --no-deps --user "$(id -u):$(id -g)" -v "$PWD/.env:/app/.env" app1 node server/vapid.js
docker compose run --rm --no-deps app1 node server/check-ai.js
docker compose up -d --wait
```

If the machine already runs Nginx, use its existing installation. Keep the other applications’ configuration unchanged.

## 3. Public origin and TLS

Point the new hostname at the VM. Allow public HTTPS and HTTP for certificate issuance. Restrict administrative access to the intended maintainers. No public Redis, SQLite, 3201 or 3202 port is needed. The following example uses Ubuntu with Nginx and the Certbot Nginx plugin installed. Use a new file and ensure neither destination already exists.

```sh
sudo cp -n deploy/krikbuzz.nginx /etc/nginx/sites-available/krikbuzz
sudo nano /etc/nginx/sites-available/krikbuzz
sudo ln -s /etc/nginx/sites-available/krikbuzz /etc/nginx/sites-enabled/krikbuzz
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d cricket.example.org --redirect
sudo certbot renew --dry-run
```

Check `/ws?matchId=demo&since=<recent-seq>` in the browser Network panel. It should upgrade with HTTP 101 and receive JSON events. Keep the API and browser on the same origin. The client derives its WebSocket host and secure protocol from the page.

## 4. Prove the public build

Run the public test from another network using a machine with the repository and `npm ci` already installed.

```sh
curl -fsS https://cricket.example.org/api/health
curl -fsS https://cricket.example.org/api/matches
npm run load -- https://cricket.example.org 50 10
```

Open the URL in a private window and follow [the test checklist](TESTING.md). Check the AI badge and verify that the model is actually answering. Check both score advancement and health from an external monitor. A static 200 response alone does not prove the simulator is running.

## 5. Maintain the service

Keep the host, storage, certificate, provider quota and billing active through **31 January 2027**. Monitor disk usage and provider errors. The database grows because history is retained. Use SQLite-aware backups on the host. Restore into a separate test volume to verify them. Keep database and environment backups private.

```sh
docker compose ps
docker compose logs --tail 80 app1 app2
df -h /
```

For a reviewed update, use `git pull --ff-only origin main`, then `docker compose up -d --build --wait`. Verify both hubs and retry the public load test. The deployment has two app processes but only one host. Machine failure still requires recovery from backup.
