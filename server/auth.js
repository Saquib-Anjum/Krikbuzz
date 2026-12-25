import { argon2, randomBytes, createHash, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { z } from 'zod'
import { rateLimit } from 'express-rate-limit'
import { abusive } from './intelligence.js'

const derive = promisify(argon2)
const digest = (token) => createHash('sha256').update(token).digest('hex')
async function encode(password, nonce = randomBytes(16).toString('hex')) {
  const hash = await derive('argon2id', {
    message: password,
    nonce: Buffer.from(nonce, 'hex'),
    memory: 19456,
    passes: 2,
    parallelism: 1,
    tagLength: 32,
  })
  return nonce + '.' + hash.toString('hex')
}
const login = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(128),
})
const signup = login.extend({
  name: z
    .string()
    .trim()
    .min(1)
    .max(36)
    .regex(/^[\p{L}\p{M}\p{N} ._'-]+$/u)
    .refine((x) => !abusive(x)),
})

export async function installAuth(app, store, env) {
  const { get, run } = store
  if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
    const { email, password } = login.parse({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })
    if (password.length < 16) throw new Error('Choose an admin password of at least 16 characters.')
    const admin = get('SELECT role FROM users WHERE email=?', email)
    if (admin && admin.role !== 'admin')
      throw new Error('Reserved admin email belongs to a fan. Use a new email.')
    if (!admin)
      run(
        "INSERT OR IGNORE INTO users(email,name,password,role) VALUES(?,'Match admin',?,'admin')",
        email,
        await encode(password)
      )
  }
  const dummy = await encode(randomBytes(24).toString('hex'))
  const limit = rateLimit({
    windowMs: 60000,
    limit: 35,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Please try again in a minute.' },
  })
  function session(res, id) {
    const user = get('SELECT id,email,name,role FROM users WHERE id=?', id)
    const token = randomBytes(32).toString('base64url')
    run('DELETE FROM sessions WHERE expires<=?', Date.now())
    run('INSERT INTO sessions VALUES(?,?,?)', digest(token), id, Date.now() + 7 * 86400000)
    return res.json({ user, token })
  }
  app.post('/api/auth/signup', limit, async (req, res) => {
    const { email, name, password } = signup.parse(req.body)
    const created = run(
      "INSERT OR IGNORE INTO users(email,name,password,role) VALUES(?,?,?,'fan')",
      email,
      name,
      await encode(password)
    )
    if (!created.changes)
      return res.status(409).json({ error: 'Email is already registered. Try logging in.' })
    return session(res, created.lastInsertRowid)
  })
  app.post('/api/auth/login', limit, async (req, res) => {
    const { email, password } = login.parse(req.body)
    const user = get('SELECT id,password FROM users WHERE email=?', email)
    const expected = user?.password || dummy
    const check = await encode(password, expected.split('.')[0])
    if (!timingSafeEqual(Buffer.from(expected), Buffer.from(check)) || !user)
      return res.status(401).json({ error: 'Check your email and password.' })
    return session(res, user.id)
  })
  function auth(req, res, next) {
    const token = req.headers.authorization?.match(/^Bearer ([\w-]+)$/i)?.[1]
    req.hash = token ? digest(token) : ''
    req.user = get(
      `SELECT u.id,u.name,u.email,u.role FROM users u
      JOIN sessions s ON u.id=s.user WHERE s.hash=? AND s.expires>?`,
      req.hash,
      Date.now()
    )
    if (!req.user) return res.status(401).json({ error: 'Please sign in again.' })
    next()
  }
  app.get('/api/auth/me', auth, (req, res) => res.json({ user: req.user }))
  app.post('/api/auth/logout', auth, (req, res) => {
    run('DELETE FROM sessions WHERE hash=?', req.hash)
    res.json({ ok: true })
  })
  return auth
}
