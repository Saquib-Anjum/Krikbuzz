# Telegram setup and command reference

[README](../README.md) · [Command list](#command-list) · [Implementation](../server/telegram.js)

**Available today** — one configured chat can receive automatic wickets from the simulator and score digests from CricketData. Each stream has its own switch. Both use the same bot, chat and daily allowance.

**Planned** — the 28 commands below describe the requested interactive bot. The server currently calls `sendMessage` only. It has no webhook, update consumer, command dispatcher or per-chat preferences. Pressing Start opens the conversation so the bot can send alerts. It does not trigger a custom welcome.

## Connect a private chat or group

1. In [BotFather](https://t.me/BotFather), send `/newbot`, choose a name and username and save the token privately. Use a dedicated bot for this demo.
2. Copy [the example settings](../.env.example) to the repository root as `.env` if needed. Set `TELEGRAM_BOT_TOKEN`. Keep alert switches off while identifying the destination.
3. Open the bot and press Start. For a group, add the bot, allow it to post and send `/start@YourBotUsername` there.
4. From the project root, run the following with Node 24. It prints chat IDs and types only. Check which chat you control before enabling alerts. Avoid sharing raw updates or token-bearing URLs.

```sh
node --env-file=.env --input-type=module <<'JS'
const token = process.env.TELEGRAM_BOT_TOKEN
if (!token) throw Error('Missing TELEGRAM_BOT_TOKEN')
const response = await fetch('https://api.telegram.org/bot' + token + '/getUpdates')
const data = await response.json()
if (!data.ok) throw Error('getUpdates failed with HTTP ' + response.status)
for (const update of data.result) {
  const chat = update.message?.chat
  if (chat) console.log(chat.id, chat.type)
}
JS
```

5. Set `TELEGRAM_CHAT_ID` to the numeric ID including any leading minus sign. Choose the switches below. Restart the process with `npm run dev` or recreate deployed containers with the updated environment.

| Setting | Effect |
| --- | --- |
| `TELEGRAM_ENABLED=1` | Send a simulated wicket with the batting team and score. Set to 0 to silence the demo. |
| `LIVE_TELEGRAM_ENABLED=1` | With `CRICKET_API_KEY`, send one digest per poll containing changed scores and newly completed fixtures. The first poll can include ongoing games. |
| `CRICKET_POLL_SECONDS=900` | Default 15-minute interval, minimum 30 seconds. Check provider quota before reducing it. |
| `TELEGRAM_DAILY_LIMIT=5` | Positive integer. SQLite reserves a slot before each attempt across both replicas. Failed sends count. The allowance resets on the next UTC date. |

## Verify delivery

- Run `node --test test/telegram.test.js test/scores.test.js` for automated checks with simulated network responses.
- For a real smoke test, enable simulated wickets and wait for a wicket on `/match`. Expect a message like `Krikbuzz simulated match — Wicket! IND 80/2`. A normal ball produces no message.
- If no ID appears, send a new command and try again. An active webhook or another polling process can interfere with update retrieval.
- If alerts stop, check permissions, startup validation, server warnings, the UTC cap and `GET /api/live-scores` for feed status. The sender times out after five seconds and does not retry. Rotate a leaked token through BotFather.
- To disable all Telegram sends, set both switches to 0 and restart. Browser notifications are configured separately.

## Command list

Proposed BotFather `/setcommands` format. Users type a slash before the name, for example `/ask Who is the top scorer?`. Registering a menu only advertises commands. Publish it once handlers are available.

```text
start - 🏏 Welcome and interactive menu
live - 🔴 View current live match
score - 📊 Live score, wickets and overs
scorecard - 📋 Full batting and bowling scorecard
lastball - 🏐 Latest delivery details
lastover - 🔄 Previous over summary
commentary - 🎙 Last six deliveries with commentary
partnership - 🤝 Current batting partnership
target - 🎯 Runs required and balls remaining
runrate - 📈 Current and required run rate
highlights - ⚡ Key match moments
result - 🏆 Latest match result
ask - 🤖 Ask AI anything about the current match
summary - 📝 AI-generated match summary
analysis - 🧠 AI-powered tactical analysis
winprob - 📊 Live winning probability
momentum - 🔥 Check match momentum
keyplayer - ⭐ Most impactful player
prediction - 🔮 AI match outcome prediction
explain - 💡 Explain the latest delivery
strategy - ♟ Suggest the next tactical move
roast - 😂 Funny AI cricket commentary
subscribe - 🔔 Enable match notifications
unsubscribe - 🔕 Disable match notifications
wickets - 🎳 Toggle wicket alerts
sixes - 🚀 Toggle six alerts
fours - 🏏 Toggle four alerts
milestones - 💯 Toggle fifty and century alerts
```

### What the web app can already supply

| Command group | Available evidence and limits |
| --- | --- |
| Score, deliveries and partnership | The demo snapshot and ordered ball log contain delivery detail. CricketData polling can skip entire overs. Never infer missing balls from a score delta. |
| Ask and recap | The demo Ask endpoint returns verified facts. Innings highlights appear after an innings ends. Unsupported questions receive a refusal. |
| Momentum and forecasts | Insights shows recent performance and next-over buckets. Match win probability, tactical advice and comedy need separate implementations. |
| Subscriptions | Environment settings control the single destination. A multi-chat bot would need stored opt-ins, per-chat preferences and a way to stop delivery. |
