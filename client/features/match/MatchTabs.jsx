import { motion } from 'motion/react'
import { useState } from 'react'
import { BarChart3, ClipboardList, Radio } from 'lucide-react'
import { Feed } from '../commentary/CommentaryFeed.jsx'
import { Scorecard } from '../scorecard/Scorecard.jsx'
import { Insights } from '../insights/MatchInsights.jsx'

export function MatchTabs({ match }) {
  const [index, select] = useState(0)
  const Panel = [Feed, Scorecard, Insights][index]
  return (
    <motion.section
      initial={{ y: 18 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className="card mainPanel"
    >
      <div className="row tabs" aria-label="Match sections">
        {['Commentary', 'Scorecard', 'Insights'].map((x, j) => {
          const Icon = [Radio, ClipboardList, BarChart3][j]
          return (
            <button key={x} aria-pressed={j === index} onClick={() => select(j)}>
              <Icon size={18} />
              {x}
            </button>
          )
        })}
      </div>
      <Panel match={match} />
    </motion.section>
  )
}
