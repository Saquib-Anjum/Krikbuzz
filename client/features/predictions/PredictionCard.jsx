import { motion } from 'motion/react'
import { buckets, current } from '../../../shared/cricket.js'
import { CheckCircle2, Clock3, LockKeyhole, Target, Trophy } from 'lucide-react'
import { usePrediction } from './usePrediction.js'
import { PredictionHistory } from './PredictionHistory.jsx'

export function Predictions({ match, user, login, rank }) {
  const { data, w, pick, previous, busy, choose, error } = usePrediction(match, user, login)
  return (
    <motion.section
      initial={{ y: 18 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className="card pad predict"
    >
      <div className="row between">
        <h2 className="row">
          <Target size={21} /> Predict the over
        </h2>
        <button className="reward" onClick={rank} aria-label="View leaderboard">
          <Trophy size={14} /> {data.points} pts
        </button>
      </div>
      {w ? (
        <>
          <p>
            How many runs in <b>over {w.over}</b>
            {w.innings !== current(match.state).number ? ' of innings ' + w.innings : ''}?
          </p>
          <div className="row picks">
            {buckets.map((value) => (
              <button
                key={value}
                disabled={busy || !!pick}
                onClick={() => choose(value)}
                className={pick?.bucket === value ? 'picked' : ''}
              >
                {pick?.bucket === value && <CheckCircle2 size={15} />}
                {value.replace('-', '–')}
              </button>
            ))}
          </div>
          <small className="row">
            {pick ? (
              <>
                <LockKeyhole size={13} /> Pick locked · Results after the over
              </>
            ) : (
              <>
                <Clock3 size={14} /> Tap to lock before the first ball
              </>
            )}
          </small>
        </>
      ) : (
        <p>The final over is in progress. Picks reopen next match.</p>
      )}
      {previous && <PredictionHistory previous={previous} />}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </motion.section>
  )
}
