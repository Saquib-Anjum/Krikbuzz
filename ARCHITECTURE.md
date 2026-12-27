# Krikbuzz Live architecture

The application has one continuously simulated room named `demo`. A match round contains one or two innings. The score resets each round while the delivery cursor increases forever.

## Request and event flow

```mermaid
flowchart TD
    Fan[React client] -->|HTTPS and WSS| Proxy[Nginx]
    Proxy --> A[Node hub A]
    Proxy --> B[Node hub B]
    A <--> DB[(SQLite WAL)]
    B <--> DB
    A <--> R[Redis pub/sub]
    B <--> R
    A --> AI[LLM adapter]
    B --> AI
    AI -->|Validated output| DB
    A --> Push[Web Push]
    B --> Push
```

For a single process, the browser connects directly to Express and `ws`. Docker Compose places two instances on the same Linux host and mounts the same **local** volume into both. A remote network filesystem is outside this design. Redis carries only notifications. Every score can be recovered from the transactional data store.

## One authoritative order

1. Both processes poll the next due time every 100 ms. When due, a writer acquires `BEGIN IMMEDIATE` and checks the deadline again under the write lock.
2. The winning writer applies `deliver` to an isolated copy of the match state. The transaction inserts the delivery, settles any completed over, stores the resulting state and advances the deadline. The second process sees the new deadline and exits.
3. The winning process broadcasts the committed ball to local sockets and publishes it to Redis. Each subscriber ignores its own node ID. The stored row already contains an immediate local call.
4. Commentary enrichment, end-of-innings highlights and push delivery start outside the write transaction. An enriched call replaces the text for the original sequence and sends a separate `commentary` event. The immutable scoring fields retain their values.
5. A process failure after commit but before broadcast is recoverable. Every 300 ms, a hub with active clients compares socket cursors with the latest stored sequence and fills gaps. Redis loss may delay cross-process chat, leaderboard and commentary updates until reconnection or a later refresh.

The default production interval is approximately 2.5 seconds. If a process was stopped, it resumes when it boots. It does not fabricate a backlog for downtime.

## Reconnect walkthrough

Suppose a phone displays ball 127, drops offline, then reconnects while 130 is current.

```mermaid
sequenceDiagram
    participant C as Phone
    participant H as Hub
    participant D as Delivery log
    C->>H: Connect with since=127
    H->>D: Read ordered rows after 127
    D-->>H: 128, 129, 130
    H-->>C: Queue 128, 129, 130
    D-->>H: Commit 131
    H-->>C: Queue 131
    C->>C: Store last applied sequence
```

The server keeps a send cursor per socket. It reads 100 rows at a time, yields to the event loop between full pages, and waits when buffered data exceeds 512 KiB. A socket draining history cannot take the fast path for a new live ball. A future gap triggers the same drain. The next page reads from the last queued sequence, including any newly committed deliveries. TCP preserves send order within a socket.

The client advances its own cursor only after applying a contiguous event with the shared reducer. It ignores duplicates, reopens the stream if a gap occurs and can refresh the snapshot on a state mismatch. Its public offline cache holds the latest state, current-round deliveries and summaries. A page load requests a consistent snapshot. Network reconnection inside an active tab uses the stored cursor. The REST history endpoint streams pages to a fixed high-water mark so a growing match cannot keep a response open indefinitely.

There is no end-to-end exactly-once delivery claim. The durable order and idempotent application prevent double-counting after network retries.

## Data model

| Table | Key and responsibility |
| --- | --- |
| `matches` | Room ID, current state JSON, next simulation deadline |
| `balls` | Primary key `(match, seq)`, round/innings and event JSON. Includes legal flag, team runs, batter, bowler, score and commentary. |
| `users`, `sessions` | Unique normalized email, password hash, role. Token hash points to a user and expiry. |
| `predictions` | Unique `(match, round, innings, over, user)`, bucket, actual total, points and void flag |
| `totals` | Aggregate points, exact picks and settled attempts per room/user |
| `chat`, `limits` | Accepted messages with author, time and moderation source. Transient per-user attempt timestamps. |
| `summaries` | Validated recap for a round and innings |
| `commentary_cache` | Approved model lines by model, players and delivery outcome |
| `subscriptions` | Browser subscription endpoint, keys and owner, kept server-side |

All SQL values are bound parameters. SQLite initializes tables and indexes in `server/store.js`. WAL allows read snapshots while a writer commits. A single writer is appropriate for the tested demo. In production, archive older rounds with a retained sequence index, add versioned schema migrations and monitor disk usage.

## Cricket and predictions

API overs are **one-based**. The scorecard uses cricket notation, so 7.5 means 47 legal balls. Run rate is `runs × 6 / legalBalls`, or zero before the first legal ball. Wides and no-balls award one extra, retain strike and consume no legal ball. A no-ball enables a free hit. Batters rotate on odd runs and after the sixth legal delivery. The generator uses only bowler-credited dismissals, rotates five bowlers, and omits byes, leg byes, run-outs, reviews and rain adjustments.

The next available prediction is exposed in the snapshot. An illegal opening delivery starts an over and locks it. A fan can pick only the next unopened over. A check and insert share the same write lock as a ball. The uniqueness constraint resolves simultaneous requests from multiple tabs.

`0-5`, `6-10` and `11+` map to ordered indices. Distance 0 awards 10, distance 1 awards 3, distance 2 awards zero. An innings-ending partial over settles at its actual total. Future unopened picks become void. The leaderboard accumulates across rounds and breaks ties by exact picks then user ID. A completed chase, ten wickets or 120 legal balls ends the relevant innings. A tied game is recorded as a tie.

## Grounding and safety

- The model sees a tightly scoped JSON request. Credentials stay on the server. No model output is executed as SQL or JavaScript.
- Commentary combines an outcome-specific opener and ending validated against approved phrases. This sacrifices variety to avoid fabricated field placements, milestones and statistics. Repeated combinations can reuse previously validated output.
- Question handling computes facts at a single snapshot sequence. Roster and over lookups check for actual records. Question routing has local patterns and a model that can select an available fact ID. The final sentence and all numbers come from server code. Irrelevant and unsupported requests receive a refusal. Ambiguous natural language can still be misclassified.
- Highlights are three distinct in-range indices into data-derived sentences. Invalid output falls back to an ordered local selection. Provider calls time out after four seconds.
- Moderation checks obvious abuse first and then, when configured, requires an explicit model allow decision. Blocked content never enters chat history. Every attempt consumes a slot in a shared rolling ten-second window.
- Passwords use Argon2id with a random salt, 19 MiB memory and two passes. The API issues random 256-bit bearer tokens, stores only their SHA-256 hashes and expires them after seven days. A tab stores its token in session storage. Script injection would put that token at risk. React escapes text and Helmet sets response headers. Signup always assigns the fan role.
- Only public shell assets are in the service worker cache. Session data and API responses are excluded. Web Push endpoints must be HTTPS and match an allowed push-service hostname.

### Forecast versus facts

The Insights forecast estimates three buckets for a hypothetical full over. A distribution based on the simulator is weighted like 24 observations, then updated with up to 36 recent deliveries. A dynamic program folds six legal balls, accounting for one-run illegal deliveries before each. Totals above 10 share a single bucket. This is a simple independent-delivery estimate. It ignores batter strength, changing tactics and an early chase finish. The question endpoint never presents it as a recorded result.

## What changes at 100,000 fans

The first limit depends on the load. A mass reconnect stresses file descriptors, memory and repeated history reads. A normal live broadcast stresses connection buffers and egress. A burst of picks or settlement stresses the single SQLite writer and synchronous Node event loop. A 500-byte event delivered to 100,000 sockets is roughly 50 MB of payload before transport overhead. Fifty local sockets cannot validate this scale.

1. Track delivery p50/p95/p99, connection count, queue depth, event-loop delay, replay distance, DB lock time, provider latency and cost.
2. Partition connections across dedicated gateways, shard by match, share serialized payloads, enforce slow-client limits and add reconnect jitter. Cache recent ordered replay segments.
3. Move writes to PostgreSQL with a match-row lock and unique picks. Use a transactional outbox with a durable ordered event stream. Batch settlement and materialize leaderboard ranks.
4. Run model calls and push in bounded worker queues with idempotency keys, spend limits and retries. Add distributed request budgets and per-room abuse controls.
5. Re-run synchronized arrivals, sustained traffic, gateway failure, slow clients and reconnect storms from multiple geographic regions.

## External scores and Telegram

The simulator owns the required `demo` contract. The optional [CricketData adapter](server/scores.js) polls aggregate scores independently. A provider outage can leave the external page stale while demo deliveries continue.

```mermaid
flowchart LR
    Provider[CricketData] -->|currentMatches| Poll[Polling replica]
    Poll --> Feed[(cricket_feed)]
    Poll --> History[(live_updates and live_picks)]
    Feed --> API[GET /api/live-scores]
    API --> Browser[React /live]
    Poll -->|Changed scores| Sender[Telegram sender]
    Demo[Committed demo wicket] --> Sender
    Sender --> Budget[(telegram_usage)]
    Sender -->|Reserved attempt| Chat[Eligible Telegram chats]
```

| Table | Identity and update rule |
| --- | --- |
| `cricket_feed` | Singleton row 1 holds the polling deadline, last update, failure flag and validated snapshot. Replicas share the deadline. |
| `live_updates` | One row per match and changed snapshot timestamp. Stores score, status, completion and the difference in total runs across innings. |
| `live_picks` | Match, user and timestamp identify a boolean pick on a gain of at least 20 runs by the next score change. A negative correction or unchanged final score voids the pending pick. |
| `telegram_usage` | UTC date identifies a shared count of alert batches. An atomic conditional upsert enforces the cap even after a restart. |

The external room accepts a pick only against a current, ready snapshot with a score and an unfinished match. It rejects a second pending pick. This market has no effect on demo over points. External Ask selects among score, rate, status, summary and wickets. A provider snapshot cannot support player-level or delivery-level claims.

The [Telegram sender](server/telegram.js) reserves budget before constructing a digest or calling Telegram. A failed request consumes budget. This favors bounded spend over guaranteed notification delivery. There is no durable notification queue. See [setup and command status](docs/TELEGRAM.md).

The optional [command listener](server/bot.js) uses long polling on app1. The `telegram_cursor` table stores the next update ID per bot. Claiming an update before handling it prevents replayed toggles but can lose a reply after a crash. Both writers consult `telegram_preferences` for private-chat subscriptions and event filters. Interactive replies bypass the scheduled alert budget. Command processing is sequential, so slow AI calls can delay subsequent commands.
