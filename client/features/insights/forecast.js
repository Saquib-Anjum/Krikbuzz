// Posterior predictive estimate for a *full* over. The prior is worth 24 deliveries.
// Track totals 0 through 10 exactly and collapse everything above 10 into bin 11.
export function forecast(balls) {
  // dot (including wickets), single, two, three, four, six, one-extra illegal
  const weights = [0.35, 0.341, 0.112, 0.013, 0.095, 0.045, 0.044].map((p) => p * 24)
  for (const b of balls.slice(-36)) {
    const index = b.legal ? [0, 1, 2, 3, 4, 6].indexOf(b.runs) : 6
    weights[index]++
  }
  const sum = weights.reduce((a, b) => a + b)
  const p = weights.map((n) => n / sum)
  let bins = [1, ...Array(11).fill(0)]
  for (let n = 0; n < 6; n++) {
    const next = Array(12).fill(0)
    // Any number of extras can precede the next legal ball. Bins >=11 absorb the tail.
    for (let run = 0; run < 11; run++) {
      for (let extras = 0; extras + run < 11; extras++) {
        for (const [idx, bat] of [0, 1, 2, 3, 4, 6].entries()) {
          if (run + extras + bat < 11) next[run + extras + bat] += bins[run] * p[6] ** extras * p[idx]
        }
      }
    }
    next[11] = Math.max(0, 1 - next.reduce((a, b) => a + b))
    bins = next
  }
  const low = Math.round(100 * bins.slice(0, 6).reduce((a, b) => a + b)),
    high = Math.round(100 * bins[11])
  return [low, 100 - low - high, high]
}
