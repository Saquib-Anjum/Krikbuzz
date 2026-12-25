// Disposable test logins. This command never opens the production database.
import { randomBytes } from 'node:crypto'
import { createApp } from './app.js'

const fresh = () => randomBytes(18).toString('base64url')
const password = fresh(),
  fanPassword = fresh(),
  email = 'admin@example.test'
const app = await createApp({
  env: { DB_PATH: ':memory:', ADMIN_EMAIL: email, ADMIN_PASSWORD: password },
})
app.server.listen(3310, '127.0.0.1', async () => {
  const url = 'http://127.0.0.1:3310'
  const res = await fetch(url + '/api/auth/signup', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'fan@example.test', name: 'Practice Fan', password: fanPassword }),
  })
  if (!res.ok) throw Error('Failed to create the temporary fan.')
  console.log('Only on this computer, until this process stops. Never post this output.')
  console.log(url)
  console.table([
    { role: 'fan', email: 'fan@example.test', password: fanPassword },
    { role: 'admin', email, password },
  ])
})
