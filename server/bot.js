import { current, overs, rate, target, deliver, roll } from '../shared/cricket.js'

const menu = [
  ['start', 'live', 'score'],
  ['scorecard', 'lastball', 'lastover'],
  ['commentary', 'partnership', 'target'],
  ['runrate', 'highlights', 'result'],
  ['ask', 'summary', 'analysis'],
  ['winprob', 'momentum', 'keyplayer'],
  ['prediction', 'explain', 'strategy'],
  ['roast', 'subscribe', 'unsubscribe'],
  ['wickets', 'sixes', 'fours'],
  ['milestones'],
].map((row) => row.map((name) => '/' + name))

function forecast(state) {
  if (state.result) return state.result
  let wins = 0,
    ties = 0
  for (let n = 0; n < 200; n++) {
    const s = structuredClone(state)
    while (!s.result) deliver(s, roll())
    if (s.result.startsWith('India')) wins++
    if (s.result === 'Match tied') ties++
  }
  return (
    'Estimate from 200 simulated finishes: India ' +
    wins / 2 +
    '%, Australia ' +
    (200 - wins - ties) / 2 +
    '%, tie ' +
    ties / 2 +
    '%.'
  )
}

export async function answerCommand(store, ai, chat, cmd, args = '') {
  const { state: s, balls } = store.snapshot()
  const i = current(s),
    b = balls.at(-1),
    recent = balls.slice(-6)
  const score = s.innings
    .map((x) => x.team + ' ' + x.runs + '/' + x.wickets + ' (' + overs(x.legal) + ' ov)')
    .join('\n')
  const line = (x) =>
    x.team +
    ' ' +
    x.label +
    ' · ' +
    x.bowler +
    ' to ' +
    x.batter +
    ' · ' +
    x.outcome +
    ' — ' +
    x.commentary
  const chase =
    s.result ||
    (target(s)
      ? 'Need ' +
        (target(s) - i.runs) +
        ' from ' +
        (120 - i.legal) +
        ' balls. Required rate ' +
        rate(target(s) - i.runs, 120 - i.legal)
      : i.done
        ? 'Target ' + (i.runs + 1)
        : 'Target set after India finish batting.')
  const momentum =
    'Last ' +
    recent.length +
    ' deliveries: ' +
    recent.reduce((a, x) => a + x.runs, 0) +
    ' runs, ' +
    recent.filter((x) => x.wicket).length +
    ' wickets.'
  const last = balls.findLast((x) => x.overEnd)
  const key = s.innings.flatMap((x) => x.batters).sort((a, b) => b.runs - a.runs)[0]
  const prefs = ['wickets', 'sixes', 'fours', 'milestones']
  if ([...prefs, 'subscribe', 'unsubscribe'].includes(cmd)) {
    if (chat < 0) return 'Manage alerts in a private chat with this bot.'
    const row = store.get('SELECT * FROM telegram_preferences WHERE chat=?', chat)
    const flags = new Set(row ? JSON.parse(row.flags) : ['wickets'])
    let active = cmd !== 'unsubscribe'
    if (prefs.includes(cmd)) {
      if (!row?.active) flags.clear()
      if (flags.has(cmd)) flags.delete(cmd)
      else flags.add(cmd)
      active = flags.size > 0
    } else if (active && !flags.size) flags.add('wickets')
    store.run(
      'INSERT OR REPLACE INTO telegram_preferences VALUES(?,?,?)',
      chat,
      Number(active),
      JSON.stringify([...flags])
    )
    return active
      ? 'Demo alerts on: ' + [...flags].join(', ') + '. Use /unsubscribe to stop.'
      : 'Alerts off. Use /subscribe to resume.'
  }
  switch (cmd) {
    case 'start':
      return '🏏 Welcome to Krikbuzz Live! India vs Australia · simulated T20. Choose a command or try /ask Who is the top scorer?'
    case 'live':
    case 'score':
      return score + '\n' + chase
    case 'scorecard':
      return s.innings
        .map((x) =>
          [
            x.team + ' ' + x.runs + '/' + x.wickets + ' · Extras ' + x.extras,
            'Batting · runs (balls) · 4s/6s',
            ...x.batters.map(
              (p, n) =>
                p.name +
                ' ' +
                (p.balls || [x.striker, x.nonStriker].includes(n)
                  ? p.runs + (p.out ? '' : '*') + ' (' + p.balls + ') · ' + p.fours + '/' + p.sixes
                  : 'DNB')
            ),
            'Bowling · overs · runs/wickets',
            ...x.bowlers.map((p) => p.name + ' ' + overs(p.balls) + ' · ' + p.runs + '/' + p.wickets),
          ].join('\n')
        )
        .join('\n\n')
    case 'lastball':
      return b ? line(b) : 'Waiting for the first ball.'
    case 'lastover':
      return last
        ? last.team +
            ' over ' +
            last.over +
            ' · ' +
            last.overRuns +
            ' runs · ' +
            balls
              .filter((x) => x.innings === last.innings && x.over === last.over)
              .map((x) => x.outcome)
              .join(' ')
        : 'No completed over yet.'
    case 'commentary':
      return recent.map(line).join('\n') || 'No deliveries yet.'
    case 'partnership':
      return i.done
        ? 'Innings complete.'
        : [i.striker, i.nonStriker].map((n) => i.batters[n].name).join(' & ') +
            ' · ' +
            i.partnership.runs +
            ' off ' +
            i.partnership.balls
    case 'target':
      return chase
    case 'runrate':
      return 'Current rate ' + rate(i.runs, i.legal) + ' · ' + chase
    case 'highlights':
      return (
        balls
          .filter((x) => x.wicket || x.runs >= 4)
          .slice(-6)
          .map(line)
          .join('\n') || 'No boundaries or wickets yet.'
      )
    case 'result':
      return (
        s.result ||
        store.get(
          "SELECT json_extract(body,'$.result') AS result FROM balls WHERE match='demo' AND round=? ORDER BY seq DESC LIMIT 1",
          s.round - 1
        )?.result ||
        'No completed match yet.'
      )
    case 'ask':
      return args
        ? (await ai.ask(args.slice(0, 300), s, balls)).answer
        : 'Try /ask Who is the top scorer?'
    case 'winprob':
      return forecast(s)
    case 'momentum':
      return momentum
    case 'keyplayer':
      return b
        ? 'Leading batter by runs: ' + key.name + ' · ' + key.runs + ' off ' + key.balls
        : 'No deliveries yet.'
    case 'summary':
    case 'analysis':
    case 'strategy':
    case 'roast':
    case 'explain':
    case 'prediction': {
      const evidence = [
        score,
        chase,
        momentum,
        b ? line(b) : '',
        cmd === 'prediction' ? forecast(s) : '',
      ]
        .filter(Boolean)
        .join('\n')
      const comment = await ai.botComment(cmd, evidence)
      return (
        evidence +
        '\n' +
        (comment ? 'AI · ' + comment : 'AI unavailable. Showing recorded data and any local estimates.')
      )
    }
    default:
      return 'Use /start to see the commands.'
  }
}

export function createBot(env, store, ai, request = fetch) {
  if (env.TELEGRAM_COMMANDS_ENABLED !== '1') return
  const token = env.TELEGRAM_BOT_TOKEN?.trim()
  if (!/^\d+:[\w-]+$/.test(token)) throw Error('Check TELEGRAM_BOT_TOKEN')
  store.db.exec(
    'CREATE TABLE IF NOT EXISTS telegram_preferences(chat INTEGER PRIMARY KEY,active INTEGER,flags TEXT); CREATE TABLE IF NOT EXISTS telegram_cursor(bot TEXT PRIMARY KEY,offset INTEGER)'
  )
  if (env.TELEGRAM_POLLER === '0') return
  const bot = token.split(':')[0],
    controller = new AbortController()
  async function call(method, data) {
    const res = await request('https://api.telegram.org/bot' + token + '/' + method, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(method === 'getUpdates' ? 30000 : 8000),
      ]),
    })
    if (!res.ok) throw Error(String(res.status))
    const body = await res.json()
    if (!body.ok) throw Error('Telegram rejected request')
    return body.result
  }
  let username, timer
  async function poll() {
    username ??= (await call('getMe', {})).username.toLowerCase()
    const offset = store.get('SELECT offset FROM telegram_cursor WHERE bot=?', bot)?.offset || 0
    const updates = await call('getUpdates', {
      offset,
      timeout: 20,
      limit: 10,
      allowed_updates: ['message'],
    })
    for (const u of updates) {
      if (controller.signal.aborted) return
      const m = u.message,
        match = m?.text?.trim().match(/^\/(\w+)(?:@(\w+))?(?:\s+([\s\S]*))?$/)
      // Claim before side effects so a restart cannot reverse a toggle.
      if (
        !store.run(
          'INSERT INTO telegram_cursor VALUES(?,?) ON CONFLICT(bot) DO UPDATE SET offset=excluded.offset WHERE offset<excluded.offset',
          bot,
          u.update_id + 1
        ).changes
      )
        continue
      if (
        !match ||
        m.from?.is_bot ||
        (match[2] && match[2].toLowerCase() !== username) ||
        m.date < Date.now() / 1000 - 300
      )
        continue
      try {
        const cmd = match[1].toLowerCase()
        const text = await answerCommand(store, ai, m.chat.id, cmd, match[3])
        if (controller.signal.aborted) return
        await call('sendMessage', {
          chat_id: m.chat.id,
          text: ('🏏 Demo T20\n' + text).slice(0, 4000),
          reply_markup: cmd === 'start' ? { keyboard: menu, resize_keyboard: true } : undefined,
        })
      } catch {
        if (!controller.signal.aborted) console.warn('Telegram command reply failed')
      }
    }
  }
  async function loop() {
    let delay = 100
    try {
      await poll()
    } catch (e) {
      delay = 5000
      if (!controller.signal.aborted)
        console.warn(
          'Telegram polling failed',
          /^\d+$/.test(e.message) ? e.message : 'network or configuration'
        )
    }
    if (!controller.signal.aborted) timer = setTimeout(loop, delay)
  }
  return {
    poll,
    start: loop,
    stop() {
      controller.abort()
      clearTimeout(timer)
    },
  }
}
