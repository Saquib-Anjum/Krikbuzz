# Demo and interview preparation

## Three-line submission draft

Use this only after checking the deployed features. Keep the AI usage log accurate.

> Krikbuzz Live streams a simulated India vs Australia T20 every 2.5 seconds and replays missed balls in order after a reconnect.<br>
> Fans predict the next over, compete on a live leaderboard and chat with abuse checks.<br>
> AI turns recorded deliveries into commentary, answers and innings highlights. The scorecard works offline, with voice questions and wicket alerts on supported devices.

## A two-minute demo

| Time | Show | Explain |
| --- | --- | --- |
| 0–15 s | Open the public URL in a private window. | A fan can watch immediately. The public simulation runs with no browser open. |
| 15–35 s | Sign in and tap a prediction bucket. | The next over locks on its first delivery, including a wide. An exact prediction earns 10 and a neighboring bucket earns 3. |
| 35–55 s | Open a second window and send a message. | The server checks the rolling limit and moderation before persisting or broadcasting text. Show a rejected message. |
| 55–75 s | Open the leaderboard, then the scorecard. | The last ball of the over and points commit together. Show wickets, legal-ball overs and extras. |
| 75–95 s | Ask “Who is the top scorer?” and compare with batting stats. Then ask about tomorrow’s weather. | The model selects an evidence type. The server computes the answer from the matching snapshot and refuses an unsupported question. |
| 95–110 s | Switch the network offline, reload the scorecard, then reconnect. | A service worker restores the shell. The last applied sequence lets the socket retrieve the missing deliveries. |
| 110–120 s | Show Insights and the test record. | The chart records past runs. The next-over distribution is an estimate. Mention local and public load measurements separately. |

## Questions to be ready for

**A user disconnects at 127. Why don’t they miss ball 130?**

The next connection includes `since=127`. The server scans the primary key for larger sequences in order. It keeps the socket in replay mode between batches and does not send live events past that cursor. If a new ball arrives during a scan, it appears in the next page. The client applies contiguous events and ignores duplicates. Read `drain` in `server/hub.js` and `processEvent` in `client/live.js`.

**What prevents made-up scores?**

The provider selects an ID from a list of facts, never a number to display. The server computes each candidate from the same stored snapshot, renders the answer and includes its sequence. Unknown questions receive a refusal. Commentary uses validated outcome-specific wording. This limits expressiveness, and a natural-language question may still select the wrong fact. Read `server/intelligence.js` and `server/lookup.js`.

**What happens when two requests pick the same over at once?**

Both requests enter the same database write-ordering mechanism as the simulator. The transaction rechecks the current prediction window. Only one insert can satisfy the composite primary key. The loser receives 409. The test sends eight competing requests.

**Why use Redis if SQLite already holds the next ball?**

Redis wakes peer processes immediately. The log provides ordered replay and gap recovery. A peer that missed a notification checks for new sequences every 300 ms. During a Redis outage, cross-process chat updates can be stale until refresh.

**What breaks first at 100,000 fans?**

A simultaneous reconnect stresses open sockets and repeated replay queries. Prediction bursts hit the single-writer database. Broadcast bandwidth and slow client buffers are likely to dominate steady-state traffic. Measure each separately. Explain the migration in ARCHITECTURE.md without claiming a 100,000-user benchmark.

**Why did 7.5 overs produce a different run rate from dividing by 7.5?**

Seven completed overs and five legal balls equal 47 balls. At 60 runs, the correct rate is `60 × 6 / 47 = 7.66`. A wide adds to the total and leaves that denominator unchanged.

## Own the implementation

Before signing the submission declaration, read the current AI policy on the challenge page. Reproduce the tests, trace the code paths above, make and test your own changes, and explain the trade-offs in your own words. Only attest to work you can accurately claim. Keep genuine commit history.
