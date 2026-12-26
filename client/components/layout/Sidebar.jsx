import { motion } from 'motion/react'
import { MessagesSquare } from 'lucide-react'
import { Ask } from '../../features/ai/AskMatch.jsx'
import { Predictions } from '../../features/predictions/PredictionCard.jsx'
import { Chat } from '../../features/chat/FanChat.jsx'

export function Sidebar({ match, user, page }) {
  return (
    <aside>
      <Ask match={match} />
      <Predictions key={user?.id || 'guest'} {...page} />
      <motion.section
        initial={{ y: 18 }}
        whileInView={{ y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="card pad chatCard"
      >
        <h2 className="row">
          <MessagesSquare size={21} /> Fan chat
        </h2>
        <Chat {...page} />
      </motion.section>
    </aside>
  )
}
