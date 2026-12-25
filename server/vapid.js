import { generateVAPIDKeys } from 'web-push'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
if (existsSync('.env') && /^VAPID_(PUBLIC|PRIVATE)_KEY=.+/m.test(readFileSync('.env', 'utf8')))
  throw new Error('Keys already exist. Reuse them to preserve subscriptions.')
const keys = generateVAPIDKeys()
appendFileSync('.env', `\nVAPID_PUBLIC_KEY=${keys.publicKey}\nVAPID_PRIVATE_KEY=${keys.privateKey}\n`, {
  mode: 0o600,
})
console.log('Keys saved privately. Set VAPID_SUBJECT=mailto:your-real-address in .env.')
