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

From the repository root on a Docker Compose host with curl, run the deployment script.

```sh
./deploy/up.sh
```

The first run creates a private, Git-ignored `.env.production` with optional services disabled. The script builds one Node 24 image, starts Redis and both hubs, waits for health checks and probes both endpoints. Rerun it after updating code or configuration. Existing production settings and the named database volume persist. Avoid `docker compose down -v` because it deletes the database.

For manual Compose commands in this shell, select the same file. Plain Compose defaults to the development .env.

```sh
export KRIKBUZZ_ENV_FILE=.env.production
docker compose ps
```

Before opening public access, configure any desired admin account in .env.production with a unique email and a password of 16 or more characters. Optional provider and Telegram settings are in [README](README.md). For background push, set VAPID_SUBJECT and generate keys once if missing.

```sh
docker compose run --rm --no-deps --user "$(id -u):$(id -g)" -v "$PWD/.env.production:/app/.env" app1 node server/vapid.js
./deploy/up.sh
```

Both hubs bind only to loopback. Redis is internal. Keep the existing Nginx sites in place and use a separate hostname for Krikbuzz.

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

For a reviewed update, use `git pull --ff-only origin main`, then `./deploy/up.sh`. Verify both hubs and retry the public load test. The deployment has two app processes but only one host. Machine failure still requires recovery from backup.

## Live scores and Telegram

The score switch links the simulation at `/match` and CricketData at `/live`. Configure these settings privately in `.env.production` and run `./deploy/up.sh` after changing them.

- Set `CRICKET_API_KEY` from [CricketData](https://cricketdata.org/). Both replicas share one poll of the first page of current matches every 900 seconds (96 requests/day). Adjust `CRICKET_POLL_SECONDS` to your quota, minimum 30. The browser checks the server cache every 30 seconds. Failed polls keep the last snapshot marked stale.
- Set `LIVE_TELEGRAM_ENABLED=1`, `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` to send updates to one chat. Keep `TELEGRAM_ENABLED=0` to exclude simulated wickets. The first poll includes ongoing matches with scores. Subsequent polls send one digest for changed scores and newly finished matches. Both alert types share `TELEGRAM_DAILY_LIMIT` (five attempts per UTC day by default). Missed sends are not retried.
- Configure the existing AI provider for an optional headline. Scores always come directly from the feed. Without a model or if generation fails, Telegram still gets the scores. Enabling the shared AI provider also enables simulation AI calls.
- Check `/api/live-scores` for status and last update. No key is exposed to browsers.

See [Telegram setup](docs/TELEGRAM.md) for chat ID discovery, delivery checks and command availability. Follow the [judge walkthrough](README.md#judge-walkthrough) on the deployed origin before sharing the link.
