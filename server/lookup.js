import { current, overs, teams } from '../shared/cricket.js'

// Recognize only players on the two simulated rosters. A missing or ambiguous
// lookup must never silently fall through to a whole-team score.
export function lookup(q, s, balls) {
  const words = q.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/)
  const roster = teams.flatMap((t) => t.players)
  const names = roster.filter((p) =>
    p
      .toLowerCase()
      .split(' ')
      .some((w) => words.includes(w) && w !== 'will')
  )
  const hasIndia = /\b(ind|india|indian)\b|first innings|innings 1/.test(q)
  const hasAustralia = /\b(aus|australia|australian)\b|second innings|innings 2/.test(q)
  if (hasIndia && hasAustralia) return { unsupported: true }
  const i = hasIndia ? s.innings[0] : hasAustralia ? s.innings[1] : current(s)
  if (!i || names.length > 1) return { unsupported: true }
  if (names.length === 1) {
    const name = names[0]
    const batting = s.innings.flatMap((x) => x.batters).find((b) => b.name === name)
    const bowling = s.innings.flatMap((x) => x.bowlers).find((b) => b.name === name)
    if (/wicket|bowl|economy/.test(q) && bowling && (bowling.balls || bowling.runs)) {
      return {
        player: `${name} has ${bowling.wickets} wickets for ${bowling.runs} runs in ${overs(bowling.balls)} overs.`,
      }
    }
    if (/run|score|fours?|sixes|bat|strike rate|balls faced|how many/.test(q) && batting?.balls) {
      const sr = ((100 * batting.runs) / batting.balls).toFixed(2)
      return {
        player: `${name} scored ${batting.runs} off ${batting.balls}, with ${batting.fours} fours and ${batting.sixes} sixes. Strike rate ${sr}.`,
      }
    }
    return { unsupported: true }
  }
  const over = q.match(/\bover (?:number )?(\d+)\b/) || q.match(/\b(\d+)(?:th|st|nd|rd) over\b/)
  if (over) {
    const n = Number(over[1])
    if (!n || n > i.overs.length) return { unsupported: true }
    const rows = balls.filter((b) => b.innings === i.number && b.over === n)
    return {
      overDetail: `${i.team} over ${n}${rows.at(-1).overEnd ? '' : ' so far'} brought ${i.overs[n - 1]} runs and ${rows.filter((b) => b.wicket).length} wickets.`,
    }
  }
  if (hasIndia || hasAustralia) {
    if (/top scor|most runs|leading scor/.test(q)) {
      const leaders = i.batters.filter((b) => b.balls).sort((a, b) => b.runs - a.runs)
      if (!leaders.length) return { unsupported: true }
      const names = leaders.filter((b) => b.runs === leaders[0].runs).map((b) => b.name)
      return { teamTop: `${i.team} top score: ${leaders[0].runs} by ${names.join(' and ')}.` }
    }
    if (/score|how many runs|wickets/.test(q) && !/need|target|rate|chase|last|most/.test(q))
      return {
        teamScore: `${i.team} scored ${i.runs} runs for ${i.wickets} wickets in ${overs(i.legal)} overs.`,
      }
    if (i !== current(s)) return { unsupported: true }
  }
  if (
    /\b(?:did|does|has|by|for)\s+(?!(?:the|our|we|he|she|i|team|this|that|they|a|last|each|ind|india|aus|australia|scored|made|hit)\b)[a-z]{3,}\b.*(?:score|make|hit|take|run|wicket)|(?:runs|score|wickets|fours|sixes) (?:of|by|for) (?!india|australia|the )\w+|\w+['’]s (?:score|runs|wickets)/.test(
      q
    )
  )
    return { unsupported: true }
  return null
}
