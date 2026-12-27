# Krikbuzz Live

A mobile-first T20 match centre. India and Australia play a continuous simulated match in room `demo`. Watch each ball, ask about a player, predict the next over and compare your score with other fans. The demo uses fictional players and deliveries. A separate optional page shows CricketData scores.

**Start here** · [Architecture](ARCHITECTURE.md) · [EC2 deployment](DEPLOY.md) · [Judge walkthrough](#judge-walkthrough) · [Telegram setup and 28 commands](docs/TELEGRAM.md) · [File guide](docs/FILES.md) · [Verification](TESTING.md)

## Judge walkthrough

[Public repository](https://github.com/Saquib-Anjum/Krikbuzz) · Created **25 Dec 2026, 18:46:22 UTC** according to [GitHub metadata](https://api.github.com/repos/Saquib-Anjum/Krikbuzz). Compare this timestamp with the organizer’s unlock time. **Public demo URL pending verification.** The domain in DEPLOY.md is an example.

1. Open [/match](http://127.0.0.1:3000/match) in a private window. Watch two deliveries without signing in. Check the run rate and watch for extras that leave the legal ball count unchanged.
2. In browser developer tools, note the last WebSocket ball sequence. Go offline for ten seconds, reconnect and compare the replay with `GET /api/matches/demo/balls?since=<seq>`. Count only events with `type: "ball"`. Commentary can update an earlier sequence.
3. Ask “Who is the top scorer?” and compare the response with the scorecard at the returned sequence. Ask “What will the next ball be?” to check refusal. Check the source badge to distinguish local and provider-backed behavior.
4. Register a fan, predict the displayed over and open another tab to watch chat. A duplicate pick should return 409. After settlement, compare the total including extras with the bucket. Exact picks earn 10 points, adjacent picks earn 3 and other picks earn 0.
5. Use the [practice accounts](#test-logins) to compare fan and admin access. Check the [test record](TESTING.md) for local results and the [architecture walkthrough](ARCHITECTURE.md) for replay, grounding and scaling.
6. On a running server, use `npm run load -- http://127.0.0.1:3000 50 10`. Expect 500 deliveries across the clients, no gaps and a maximum below 1,000 ms. Repeat against the actual HTTPS origin before claiming hosted performance.

## Run locally

Use Node.js 24.8 or newer and npm. Node 24 is the tested major. The server uses built-in SQLite and Argon2. Run these commands in the folder containing `package.json`.

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). The development command builds the React app before starting the API and WebSocket server. Restart it to pick up code changes. No account or external service is needed to watch. Use **Log in → Create account** to post or predict. The match keeps running without viewers as long as the process stays up.

For a production build, run `npm run build` and then `npm start`. The default persistent file is `data/live.sqlite`. Keep it on a durable, writable disk. A keyless first launch seeds 47 deliveries before normal play starts. A fresh database with a model configured starts from ball one.

## Test logins

After `npm ci`, run `npm run practice`. This starts an isolated instance at [http://127.0.0.1:3310](http://127.0.0.1:3310) with these accounts and **prints a fresh password for each in the local terminal**. Stop it with Ctrl+C. Its users and state are discarded.

| Role | Local email | Try this |
| --- | --- | --- |
| Fan | `fan@example.test` | Post chat, predict the next over and see points settle |
| Admin | `admin@example.test` | Click the account name and choose **Simulate a ball** |

The hosted site allows public fan registration. It has no universal test password. To provision one admin on a persistent deployment, set both admin variables before the first public boot. The bootstrap never promotes an existing fan or changes an existing password. Never publish the admin password.

## Enable the LLM and alerts

Copy [`.env.example`](.env.example) to `.env` with `Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` in Bash. Edit that private file, then restart. Avoid pasting credentials into chat, issues, screenshots or client code.

| Variables | Purpose |
| --- | --- |
| `GROQ_API_KEY`, `LLM_MODEL` | Default [Groq](https://console.groq.com/keys) integration. The example selects `llama-3.1-8b-instant`. Choose a JSON-capable model available on your account. |
| `LLM_BASE_URL`, `LLM_API_KEY` | Optional OpenAI-compatible provider. Include the API version, e.g. `http://127.0.0.1:11434/v1` for a separately running local server. Set its model name too. |
| `LLM_CACHE` | Reuse validated calls for the same model, players and outcome by default. Set to `0` to call the provider afresh for every delivery. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Optional initial admin. Use a unique password of at least 16 characters. |
| `HOST`, `PORT`, `DB_PATH`, `BALL_MS` | Binding, durable SQLite path and simulator cadence. Default interval is 2450 ms. |
| `REDIS_URL`, `REDIS_CHANNEL` | Use the same values for hubs that share the same database. See the Compose setup. |
| `TRUST_PROXY` | Set to `1` only behind one trusted reverse proxy that replaces the forwarded client IP. |
| `VAPID_SUBJECT` | Real contact such as `mailto:you@yourdomain.com`. Run `npm run vapid` once to append private and public keys. Keep both stable. |

Run **`npm run ai:check`** after configuring the provider. It makes four real requests for constrained commentary, question routing, moderation and highlights. Check quotas and billing first. With caching disabled, a 2.5-second cadence alone can use about 34,560 commentary calls per day. The simulator continues even if no one is watching. The cache reduces calls when outcomes repeat. Check the provider dashboard before leaving this running.

Voice input uses browser speech recognition when available. It may send audio to the browser vendor. The microphone runs only on request. Sign in on HTTPS, grant notification permission and tap the bell for background Web Push. Without VAPID settings or when signed out, the bell requests page-open alerts on supported devices. Open the site online once, then use the cached scorecard offline. Predictions and chat require a connection.

## Feature status

| Area | Behavior |
| --- | --- |
| M1 | Argon2id passwords, opaque expiring bearer tokens, server-enforced roles, logout |
| M2 | Persistent delivery log and live scorecard, two 20-over innings, extras, free hits, chases and match loops |
| M3 | Ordered WebSocket replay, sequence de-duplication, heartbeat, reconnect and HTTP recovery |
| M4 | One next-over pick per fan, transaction-protected lock, exact/adjacent scoring, live top 100 |
| M5 | Chat history, live delivery, shared 5-in-10-second limit, local abuse checks, optional LLM classification |
| M6 | Grounded commentary, player and over lookups, match questions, refusals and recent-delivery recap |
| M7 | Responsive navigation, filters, focus states, keyboard dialogs, labeled controls, reconnect and empty states |
| G1 | Two Node processes on one machine, Redis pub/sub and a shared WAL database |
| G2 | Three highlights per completed innings, selected from recorded facts |
| Extras | PWA scorecard, voice questions, wicket alerts, momentum chart and a statistical next-over forecast |

**Provider status matters.** With no key, local rules supply lines, supported answers, moderation and highlights. A local badge identifies this mode. It does not exercise an LLM. A configured provider supplies constrained JSON. If unavailable, answers and commentary have deterministic fallbacks. Chat that needs model review returns 503 until moderation recovers. Local word matching is incomplete and may flag harmless phrases. See [verification limits](TESTING.md).

## Public contract

Send JSON and, where required, `Authorization: Bearer <token>`. Replace `:id` with `demo`. Public access covers scores, replay, standings, chat history and Ask. Posting chat, predicting, managing subscriptions and simulating require auth.

| Method and path | Request or response |
| --- | --- |
| `GET /api/health` | `{"status":"ok"}` |
| `POST /api/auth/signup` | `{email,password,name}` returns `{token,user}`. Fan password length 8–128. |
| `POST /api/auth/login` | `{email,password}` returns `{token,user}` |
| `GET /api/matches` | `{matches}` with current sequence and next prediction window |
| `GET /api/matches/:id` | Consistent room snapshot with state, current round deliveries, chat, leaderboard and summaries |
| `GET /api/matches/:id/balls?since=41` | `{balls}` strictly after 41 across rounds in ascending order |
| `/ws?matchId=demo&since=41` | WebSocket. Ball events use `type: "ball"`, `seq`, `outcome`, `runs`, `legal`, `wicket`, `score`, `commentary` and more. Other types are `commentary`, `chat`, `summary` and `leaderboard`. |
| `POST /api/matches/:id/predictions` | `{"innings":1,"over":9,"bucket":"6-10"}`. Read the current window first. Valid buckets are `0-5`, `6-10`, `11+`. Optional `round` rejects stale picks. Duplicate or closed window returns 409. |
| `GET /api/matches/:id/predictions` | Signed-in fan’s latest 40 picks and cumulative points |
| `GET /api/matches/:id/leaderboard` | `{leaderboard}` with rank, points, exact picks and attempts |
| `GET /api/matches/:id/chat` | Last 60 messages in ascending order |
| `POST /api/matches/:id/chat` | `{"text":"Great over!"}`. Blocked text returns 422. Too many attempts returns 429. |
| `POST /api/matches/:id/ask` | `{"question":"Who is the top scorer?"}` returns `{answer,seq,source}` and a fact ID for supported questions |
| `POST /api/matches/:id/simulate` | Admin only. Adds one delivery, leaving automatic play enabled. |
| `POST /api/push`, `DELETE /api/push` | Register a browser subscription or remove its endpoint |

### Exact route templates and optional extensions

The replay templates are `GET /api/matches/:id/balls?since=<seq>` and `/ws?matchId=<id>&since=<seq>`. Use the last applied integer sequence. The examples above use 41. Authenticated requests include the bearer token, including personal prediction history.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/auth/me`, `POST /api/auth/logout` | Inspect or revoke the current session |
| `GET /api/live-scores` | Cached external fixtures for [/live](http://127.0.0.1:3000/live). Configure `CRICKET_API_KEY` and optionally `CRICKET_POLL_SECONDS` (default 900). |
| `GET /api/live-scores/:id` | External match room, using a provider ID from the feed |
| `GET /api/live-scores/:id/pick`, `POST /api/live-scores/:id/pick` | Authenticated external score-change pick. Submit `{pick,updated}` with a boolean and the feed timestamp. |
| `POST /api/live-scores/:id/chat`, `POST /api/live-scores/:id/ask` | External room chat and snapshot questions using `{text}` and `{question}` |

## AI usage log

| Use | Input and validation |
| --- | --- |
| Development | OpenAI Codex assisted with architecture, source implementation, test writing, interface, debugging and documentation from the supplied challenge. Review the code and keep this statement accurate as the project evolves. |
| Live commentary | Only the two players, outcome, runs and allowed phrases go to the model. Both parts must match the permitted phrases for that ball. |
| Ask the match | The question and available fact IDs go to the model. Server code resolves roster names, computes numbers and renders the selected fact. Arbitrary generated prose cannot reach the answer. |
| Fan safety | A local filter checks obvious abuse. With a provider, remaining message text goes for a boolean English/Hindi/Hinglish classification before storage. |
| Innings recap | The model orders three distinct validated highlight indices. Server code renders their source facts. |
| External scores | `liveAnswer` selects a snapshot fact. `liveCaption` can add a short headline to Telegram based on up to three updates. Character and length checks exclude digits but cannot guarantee the wording is accurate. The score lines come from the feed. |
| Forecast | A local probabilistic calculation uses the simulator distribution and recent deliveries. It is shown as an estimate in Insights and is excluded from factual answers. |

Third-party model use can transmit question text and chat content. Inform users before public use. The code does not send signup credentials, session tokens or database access to the model.

## Code map

- `shared/cricket.js` defines the scoring reducer and prediction windows.
- `server/store.js` owns SQL, transaction boundaries, settlement and snapshots.
- `server/app.js`, `auth.js`, `hub.js` and `push.js` handle HTTP, identity, replay and notifications.
- `server/intelligence.js` and `server/lookup.js` handle validated generation and evidence lookup.
- `client/features/match/useLiveMatch.js` reconnects and applies events. The React components live in `client/`.
- `test/` contains the contract suite, browser journey and fan-out harness.

The flags come from flag-icons. Inter and Manrope are bundled through Fontsource. The interface uses Lucide icons and a custom stadium illustration.

## Telegram and submission checks

[Telegram setup and all 28 command names](docs/TELEGRAM.md) covers `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_DAILY_LIMIT`, `TELEGRAM_ENABLED` and `LIVE_TELEGRAM_ENABLED`. Automatic simulated wicket alerts and external score digests are implemented. Set `TELEGRAM_COMMANDS_ENABLED=1` on the server for interactive commands. Use one poller per bot. Try `/start`, then `/score`.

Before submitting, check the [file guide](docs/FILES.md) against the pushed branch. Run `npm test`, `npm run build` and `npm run test:e2e` with the documented prerequisites. Scan the working tree and full Git history for secrets, rotate exposed credentials and remove sensitive history before sharing. Verify the HTTPS link in an incognito window, including WebSocket upgrade and replay. Record the URL and measured results in [TESTING.md](TESTING.md).
