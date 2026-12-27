import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { start, current, deliver, points, predictionWindow } from '../shared/cricket.js'
import { fallbackLine } from './intelligence.js'

export function openStore(path) {
  mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec(`PRAGMA busy_timeout=4000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users(
      id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','fan')));
    CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,user INTEGER REFERENCES users,expires INTEGER);
    CREATE TABLE IF NOT EXISTS matches(id TEXT PRIMARY KEY,state TEXT NOT NULL,due INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS balls(
      match TEXT,seq INTEGER,round INTEGER,innings INTEGER,body TEXT NOT NULL,
      PRIMARY KEY(match,seq)) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS by_round ON balls(match,round,seq);
    CREATE TABLE IF NOT EXISTS predictions(
      match TEXT,round INTEGER,innings INTEGER,over INTEGER,user INTEGER REFERENCES users,
      bucket TEXT CHECK(bucket IN ('0-5','6-10','11+')),points INTEGER,actual INTEGER,void INTEGER DEFAULT 0,
      PRIMARY KEY(match,round,innings,over,user));
    CREATE INDEX IF NOT EXISTS per_fan ON predictions(user,match,round);
    CREATE TABLE IF NOT EXISTS totals(match TEXT,user INTEGER REFERENCES users,points INTEGER,
      correct INTEGER,played INTEGER,PRIMARY KEY(match,user));
    CREATE INDEX IF NOT EXISTS rankings ON totals(match,points DESC,correct DESC,user);
    CREATE TABLE IF NOT EXISTS chat(id INTEGER PRIMARY KEY,match TEXT,user INTEGER REFERENCES users,
      text TEXT NOT NULL,timestamp INTEGER,moderation TEXT);
    CREATE INDEX IF NOT EXISTS by_room ON chat(match,id);
    CREATE TABLE IF NOT EXISTS limits(user INTEGER,at INTEGER);
    CREATE INDEX IF NOT EXISTS recent ON limits(at);
    CREATE TABLE IF NOT EXISTS commentary_cache(event TEXT PRIMARY KEY,line TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS summaries(match TEXT,round INTEGER,innings INTEGER,body TEXT,
      PRIMARY KEY(match,round,innings));
    CREATE TABLE IF NOT EXISTS subscriptions(endpoint TEXT PRIMARY KEY,user INTEGER REFERENCES users,body TEXT);
  `)
  db.exec(`CREATE TABLE IF NOT EXISTS live_updates(match TEXT,at INTEGER,body TEXT,delta INTEGER,PRIMARY KEY(match,at));
 CREATE TABLE IF NOT EXISTS live_picks(match TEXT,user INTEGER,at INTEGER,pick INTEGER,result INTEGER,PRIMARY KEY(match,user,at));`)
  const run = (sql, ...args) => db.prepare(sql).run(...args)
  const get = (sql, ...args) => db.prepare(sql).get(...args)
  const all = (sql, ...args) => db.prepare(sql).all(...args)
  function tx(fn, read = false) {
    db.exec(read ? 'BEGIN' : 'BEGIN IMMEDIATE')
    try {
      const value = fn()
      db.exec('COMMIT')
      return value
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
  }
  run("INSERT OR IGNORE INTO matches VALUES('demo',?,0)", JSON.stringify(start()))
  const state = () => JSON.parse(get("SELECT state FROM matches WHERE id='demo'").state)
  const since = (seq, n = 200) =>
    all("SELECT body FROM balls WHERE match='demo' AND seq>? ORDER BY seq LIMIT ?", seq, n).map((r) =>
      JSON.parse(r.body)
    )
  const standings = () =>
    all(`SELECT u.id AS userId,u.name,t.points,t.correct,t.played
      FROM totals t JOIN users u ON u.id=t.user WHERE t.match='demo'
      ORDER BY t.points DESC,t.correct DESC,t.user LIMIT 100`).map((r, j) => ({ ...r, rank: j + 1 }))
  function settle(b) {
    const key = [b.matchId, b.round, b.innings, b.over]
    for (const { user, bucket } of all(
      'SELECT user,bucket FROM predictions WHERE match=? AND round=? AND innings=? AND over=? AND points IS NULL',
      ...key
    )) {
      const n = points(bucket, b.overRuns)
      run(
        'UPDATE predictions SET points=?, actual=? WHERE match=? AND round=? AND innings=? AND over=? AND user=?',
        n,
        b.overRuns,
        ...key,
        user
      )
      run(
        `INSERT INTO totals VALUES(?,?,?,?,1) ON CONFLICT(match,user) DO UPDATE SET
        points=points+excluded.points,correct=correct+excluded.correct,played=played+1`,
        b.matchId,
        user,
        n,
        Number(n === 10)
      )
    }
    if (b.inningsEnd)
      run('UPDATE predictions SET void=1 WHERE match=? AND round=? AND innings=? AND over>?', ...key)
  }
  function tick(interval, force = false, outcome, at = Date.now()) {
    return tx(() => {
      const row = get("SELECT state,due FROM matches WHERE id='demo'")
      if (!force && row.due > at) return
      const s = JSON.parse(row.state)
      const ball = deliver(s, outcome, at)
      ball.commentary = fallbackLine(ball)
      ball.source = 'local'
      run(
        'INSERT INTO balls VALUES(?,?,?,?,?)',
        s.id,
        s.seq,
        s.round,
        current(s).number,
        JSON.stringify(ball)
      )
      if (ball.overEnd) settle(ball)
      run('UPDATE matches SET state=?,due=? WHERE id=?', JSON.stringify(s), at + interval, s.id)
      return { ball, state: s }
    })
  }
  function predict(user, p) {
    return tx(() => {
      const s = state(),
        w = predictionWindow(s)
      if (!w || p.innings !== w.innings || p.over !== w.over || (p.round != null && p.round !== w.round))
        return null
      const change = run(
        'INSERT OR IGNORE INTO predictions(match,round,innings,over,user,bucket) VALUES(?,?,?,?,?,?)',
        s.id,
        w.round,
        p.innings,
        p.over,
        user,
        p.bucket
      )
      return change.changes ? { ...w, bucket: p.bucket } : null
    })
  }
  function snapshot() {
    return tx(() => {
      const s = state()
      return {
        state: s,
        ...s,
        score: current(s).runs,
        wickets: current(s).wickets,
        prediction: predictionWindow(s),
        balls: all('SELECT body FROM balls WHERE match=? AND round=? ORDER BY seq', s.id, s.round).map(
          (r) => JSON.parse(r.body)
        ),
        chat: all(`SELECT c.id,u.id AS userId,u.name,c.text,c.timestamp FROM chat c
          JOIN users u ON u.id=c.user WHERE c.match='demo' ORDER BY c.id DESC LIMIT 60`).reverse(),
        leaderboard: standings(),
        summaries: all(
          "SELECT body FROM summaries WHERE match='demo' ORDER BY round DESC,innings DESC LIMIT 2"
        ).map((r) => JSON.parse(r.body)),
      }
    }, true)
  }
  function allowMessage(user, now = Date.now()) {
    return tx(() => {
      run('DELETE FROM limits WHERE at<=?', now - 10000)
      if (get('SELECT COUNT(*) AS n FROM limits WHERE user=?', user).n >= 5) return false
      run('INSERT INTO limits VALUES(?,?)', user, now)
      return true
    })
  }
  return { db, get, run, all, tx, state, since, tick, predict, standings, snapshot, allowMessage }
}
