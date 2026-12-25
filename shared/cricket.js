// The server and the browser fold the same ordered delivery stream.
export const OVERS = 20
export const buckets = ['0-5', '6-10', '11+']
export const teams = [
  {
    code: 'IND',
    name: 'India',
    players: [
      'Aarav Mehta',
      'Kabir Singh',
      'Rishabh Rao',
      'Arjun Shah',
      'Ishaan Joshi',
      'Dev Malik',
      'Ravi Nair',
      'Ayaan Khan',
      'Harsh Patel',
      'Veer Yadav',
      'Nikhil Roy',
    ],
  },
  {
    code: 'AUS',
    name: 'Australia',
    players: [
      'Josh Carter',
      'Max Walker',
      'Noah Ellis',
      'Owen Smith',
      'Luke Webb',
      'Ben Harris',
      'Liam Scott',
      'James Hart',
      'Jack White',
      'Will Clarke',
      'Tom Fraser',
    ],
  },
]
export const overs = (n) => `${Math.floor(n / 6)}.${n % 6}`
export const rate = (runs, n) => (n ? Number(((6 * runs) / n).toFixed(2)) : 0)
export const points = (bucket, runs) =>
  [10, 3, 0][Math.abs(buckets.indexOf(bucket) - (runs <= 5 ? 0 : runs <= 10 ? 1 : 2))]
function innings(number) {
  const team = teams[number - 1],
    opponent = teams[2 - number]
  return {
    number,
    team: team.code,
    runs: 0,
    wickets: 0,
    legal: 0,
    deliveries: 0,
    extras: 0,
    striker: 0,
    nonStriker: 1,
    overs: [],
    done: false,
    batters: team.players.map((name) => ({ name, runs: 0, balls: 0, fours: 0, sixes: 0, out: false })),
    bowlers: opponent.players.slice(6).map((name) => ({ name, balls: 0, runs: 0, wickets: 0 })),
    partnership: { runs: 0, balls: 0 },
  }
}
export function start(round = 1, seq = 0) {
  return { id: 'demo', round, seq, innings: [innings(1)], result: null }
}
export const current = (s) => s.innings.at(-1)
export const target = (s) => (s.innings.length === 2 ? s.innings[0].runs + 1 : null)
export const bowlerIndex = (i) => Math.floor(i.legal / 6) % 5

// Overs are one-based in the API. A wide can start an over without using up a legal ball.
export function predictionWindow(s) {
  const i = current(s)
  if (s.result) return { round: s.round + 1, innings: 1, over: 1 }
  if (i.done) return { round: s.round, innings: 2, over: 1 }
  const over = i.overs.length + 1
  if (over <= OVERS) return { round: s.round, innings: i.number, over }
  return i.number === 1 ? { round: s.round, innings: 2, over: 1 } : null
}

export function roll(random = Math.random) {
  const value = random()
  if (value < 0.032) return 'Wd'
  if (value < 0.044) return 'Nb'
  if (value < 0.094) return 'W'
  if (value < 0.394) return '0'
  if (value < 0.735) return '1'
  if (value < 0.847) return '2'
  if (value < 0.86) return '3'
  if (value < 0.955) return '4'
  return '6'
}

// Mutates a transaction-local copy. In this simulator illegal balls carry one extra only.
export function deliver(s, outcome = roll(), time = Date.now()) {
  if (s.result) Object.assign(s, start(s.round + 1, s.seq))
  if (current(s).done) s.innings.push(innings(2))
  const i = current(s),
    over = Math.floor(i.legal / 6) + 1,
    ball = (i.legal % 6) + 1
  const batter = i.batters[i.striker],
    bowler = i.bowlers[bowlerIndex(i)]
  if (i.freeHit && outcome === 'W') outcome = '0'
  const legal = !['Wd', 'Nb'].includes(outcome),
    wicket = outcome === 'W'
  const runs = legal ? Number(outcome) || 0 : 1
  if (legal) i.freeHit = false
  if (outcome === 'Nb') i.freeHit = true
  i.deliveries++
  i.runs += runs
  i.overs[over - 1] = (i.overs[over - 1] ?? 0) + runs
  i.partnership.runs += runs
  bowler.runs += runs
  if (legal) {
    i.legal++
    bowler.balls++
    batter.balls++
    i.partnership.balls++
    batter.runs += runs
    if (runs === 4) batter.fours++
    if (runs === 6) batter.sixes++
    if (wicket) {
      i.wickets++
      bowler.wickets++
      batter.out = true
      i.partnership = { runs: 0, balls: 0 }
      if (i.wickets < 10) i.striker = i.wickets + 1
    }
    if ((runs % 2 === 1) !== (ball === 6)) [i.striker, i.nonStriker] = [i.nonStriker, i.striker]
  } else i.extras++
  const chased = target(s) !== null && i.runs >= target(s)
  i.done = i.legal === OVERS * 6 || i.wickets === 10 || chased
  if (i.done && i.number === 2) {
    const margin = s.innings[0].runs - i.runs
    s.result = chased
      ? `Australia won by ${10 - i.wickets} wicket${i.wickets === 9 ? '' : 's'}`
      : margin
        ? `India won by ${margin} run${margin === 1 ? '' : 's'}`
        : 'Match tied'
  }
  return {
    type: 'ball',
    matchId: s.id,
    seq: ++s.seq,
    round: s.round,
    innings: i.number,
    team: i.team,
    over,
    ball,
    label: `${over - 1}.${ball}`,
    batter: batter.name,
    bowler: bowler.name,
    outcome,
    legal,
    wicket,
    runs,
    extras: legal ? 0 : 1,
    overRuns: i.overs.at(-1),
    overEnd: (legal && ball === 6) || i.done,
    inningsEnd: i.done,
    score: {
      runs: i.runs,
      wickets: i.wickets,
      legalBalls: i.legal,
      overs: overs(i.legal),
      runRate: rate(i.runs, i.legal),
    },
    result: s.result,
    timestamp: time,
  }
}
