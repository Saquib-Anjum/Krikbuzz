import { createAI } from './intelligence.js'
import { start, deliver } from '../shared/cricket.js'
const ai = createAI()
if (!ai.enabled) {
  console.error('Local mode. Set GROQ_API_KEY or LLM_BASE_URL first.')
  process.exitCode = 1
} else {
  const state = start()
  const balls = ['4', '1', '0', '6', '1', '0', ...Array(10).fill('W')].map((o) => deliver(state, o))
  const checks = [
    ['constrained commentary', Boolean(await ai.commentary(balls[0]))],
    ['question routing', (await ai.ask('Who is the top scorer?', state, balls)).source === 'model'],
    ['chat classification', (await ai.moderate('Nice shot!')) === 'model'],
    ['innings highlights', (await ai.summarize(state, balls)).source === 'model'],
  ]
  for (const [name, ok] of checks) {
    console.log(ok ? 'PASS' : 'FAIL', name)
    if (!ok) process.exitCode = 1
  }
  if (process.exitCode)
    console.error(
      'Check credentials, quota, JSON mode, timeout and model selection. No credentials logged.'
    )
}
