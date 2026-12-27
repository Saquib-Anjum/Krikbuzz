# Verification record

Local checks on 25 December 2026 used Node.js 24.24.0, npm 11.21.3, Chromium and a local Redis server. A clean clone was installed using `npm ci`, built and tested. The test harness received these results.

| Check | Result |
| --- | --- |
| Node tests | 17 passed, 0 failed |
| Chromium mobile journey | Passed sign-up, question, pick, chat, rejection, offline reload, reconnection and Insights |
| Responsive widths | No page overflow at 320, 360, 390, 768, 915 and 1366 px in the tested view |
| Two Node processes with Redis, warm run | 50 clients × 6 balls, 300/300 received, p95 13 ms, max 15 ms |
| Clean install, two Node processes with Redis | 50 clients × 10 balls, 500/500 received, min 4 ms, p95 25 ms, max 28 ms |
| Redis unreachable, same-host DB fallback | 50 clients × 6 balls, 300/300 received, p95 293 ms, max 295 ms |
| Replay | HTTP and WebSocket agreed. The clean run replayed 49–58 and continued with live 59. A separate test covered more than 200 missed deliveries across a round boundary. |
| Provider adapter | Mocked valid, invalid, slow and unavailable responses. A withheld model response did not block the live ball. |
| Web Push setup | VAPID setup, authenticated registration, endpoint restrictions and revocation passed locally. |
| Production dependency audit | npm reported 0 known vulnerabilities at the time of the check. |

Latency runs used local processes on the same machine without a public TLS proxy. They measure milliseconds from the server event timestamp to receipt in the Node WebSocket client. The harness starts measuring after all clients connect. It checks sequence continuity for every socket, tests a new connection from an older cursor and compares replay against HTTP.

**Unverified here** — external model responses and quota, microphone access, delivery through a real push service, Docker image build, Nginx TLS configuration, public incognito access, remote latency and long-term uptime. The YAML files were parsed locally. Docker and Nginx were unavailable in the build environment. CI includes a Compose smoke test for execution once pushed.

## Repeat the checks

```sh
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Set `CHROME_BIN` to an existing Chromium binary to use it instead. The browser test starts a temporary server on port 3299. It does not read the production database.

With the server running, use another terminal for the load test.

```sh
npm run load -- http://127.0.0.1:3000 50 10
npm run load -- http://127.0.0.1:3201,http://127.0.0.1:3202 50 10
```

Use the first line for a single local process and the second for Compose. For the final deployment, substitute its public HTTPS origin. Use synchronized clocks for remote measurements. The test fails on sequence gaps, duplicates, missing deliveries and arrivals taking 1000 ms or longer.

## Manual checks before sharing

- Verify `npm run ai:check` reports four passes with the actual key. Ask a supported question, inspect its answer sequence, and try a question about tomorrow’s weather.
- Sign up in an incognito tab and watch a second tab receive the same chat message and leaderboard update. Confirm rejected text stays out of history.
- Stop one hub, confirm fans reconnect, then restore it. Recheck the load test.
- Use a compatible HTTPS phone. Try **Ask → microphone**, then sign in, enable the bell, close the tab and wait for a wicket. Reopen offline after a successful online visit.
- Record the real public test results and any remaining limitations in this document before submission.

## Telegram and external scores

Run `node --test test/telegram.test.js test/scores.test.js` to isolate these integrations. The two files passed locally on 27 December 2026 using Node 22.24.0. This narrow check uses test doubles. Use Node 24.8+ for the application and full suite. For real alert delivery follow the [Telegram smoke test](docs/TELEGRAM.md#verify-delivery).

## Submission evidence

| Check | Evidence or remaining action |
| --- | --- |
| Repository visibility | [GitHub metadata](https://api.github.com/repos/Saquib-Anjum/Krikbuzz) returned `private=false` and `created_at=2026-12-25T18:46:22Z`. Organizer unlock time still needed for comparison. |
| Secrets | A limited local history check found only `.env.example` among environment, PEM, secret and SQLite filenames and no matches for selected Groq, Telegram, GitHub, AWS and private key patterns. This cannot certify a clean history. Run a full secret scanner on all branches and the submission tree. |
| Hosted walkthrough | Record the final URL, commit, UTC test time, private-window result, hosted 50-client delivery count, p95, maximum and replay range. Local measurements above apply only to the earlier test environment. |
