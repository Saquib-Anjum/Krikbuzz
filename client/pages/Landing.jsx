import { useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  Radio,
  Plus,
  Target,
  Sparkles,
  MessagesSquare,
} from 'lucide-react'
import { BallFlight } from '../features/match/BallFlight.jsx'
import '../styles/landing.css'

const features = [
  [
    Target,
    'Call the next over',
    'Pick a run range before the first ball. An exact call earns 10 points on the leaderboard.',
  ],
  [
    Sparkles,
    'Ask the match',
    'Try “Who’s the top scorer?” or use your voice to catch up on the last over. Answers draw on recorded deliveries.',
  ],
  [
    MessagesSquare,
    'Find your crowd',
    'Celebrate a six, debate the chase and swap predictions in the moderated fan chat.',
  ],
]
const ideas = [
  [
    'Private fan leagues',
    'Invite friends to a season-long prediction league and see who reads the game best.',
  ],
  [
    '3D shot replays',
    'Rotate the field and trace a boundary from bat to stands, with field placements in view.',
  ],
  [
    'Commentary in your language',
    'Switch between English, Hindi and regional commentary without losing your place in the over.',
  ],
]
function Logo() {
  return (
    <a className="wordmark" href="/">
      <img width="36" height="36" src="/mark.svg" alt="" />
      Krikbuzz<span>Live</span>
    </a>
  )
}
function Orbit({ hero }) {
  return (
    <div className="orbit" aria-hidden="true">
      <svg viewBox="0 0 600 600" fill="none" stroke="currentColor">
        <circle cx="300" cy="300" r="255" strokeDasharray="1 8" strokeWidth="5" />
        <circle cx="300" cy="300" r="230" />
        <g transform="rotate(-32 300 300)">
          <ellipse cx="300" cy="300" rx="354" ry="124" />
          <ellipse cx="300" cy="300" rx="376" ry="144" strokeDasharray="5 14" />
          <path d="M-54 300 A354 124 0 0 1 300 176" stroke="#c9ff50" strokeWidth="3" />
          <circle cx="-54" cy="300" r="7" fill="#c9ff50" />
          <circle cx="654" cy="300" r="6" fill="white" />
        </g>
      </svg>
      <div className="stillBall" />
      <BallFlight banner={hero} hero />
    </div>
  )
}
export function Landing() {
  const hero = useRef(null)
  const [open, setOpen] = useState(0)
  return (
    <div className="landing">
      <div className="opening" ref={hero}>
        <div className="landingNav wrap">
          <Logo />
          <div className="links">
            <a href="#features">Features</a>
            <a href="#future">What’s next</a>
          </div>
          <a className="enter" href="/match">
            Match centre <ArrowUpRight size={17} />
          </a>
        </div>
        <main className="intro wrap">
          <motion.div
            className="pitchCopy"
            initial={{ y: 22 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="kicker">
              <Radio size={18} /> India vs Australia &nbsp; / &nbsp; T20 simulation
            </div>
            <h1>
              Cricket,
              <br />
              <em>in motion.</em>
            </h1>
            <p>
              Follow every ball, predict the next over and talk cricket with fans as the match unfolds.
            </p>
            <div className="actions">
              <a className="launch" href="/match">
                Enter match centre <ArrowRight size={20} />
              </a>
              <a href="#features">
                Explore <ArrowDown size={17} />
              </a>
            </div>
          </motion.div>
          <Orbit hero={hero} />
        </main>
      </div>
      <section id="features" className="wrap chapter">
        <div className="kicker">01 &nbsp; / &nbsp; Inside the match centre</div>
        <h2>More than the score.</h2>
        <div className="featureList">
          {features.map(([Icon, title, copy], i) => (
            <motion.article
              key={title}
              initial={{ y: 35 }}
              whileInView={{ y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.48, delay: i * 0.08 }}
            >
              <Icon size={34} />
              <h3>{title}</h3>
              <p>{copy}</p>
            </motion.article>
          ))}
        </div>
      </section>
      <section id="future" className="future">
        <div className="wrap chapter">
          <div>
            <div className="kicker">02 &nbsp; / &nbsp; Future ideas</div>
            <h2>What’s next?</h2>
            <p>Concepts we’re exploring for future matches.</p>
          </div>
          <div>
            {ideas.map(([title, copy], i) => (
              <div className="idea" key={title}>
                <button
                  aria-expanded={open === i}
                  aria-controls={'idea' + i}
                  onClick={() => setOpen(open === i ? -1 : i)}
                >
                  {title}
                  <Plus size={23} />
                </button>
                <p id={'idea' + i} hidden={open !== i}>
                  {copy}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <footer className="wrap">
        <Logo />
        <a href="/match">
          Enter match centre <ArrowUpRight size={18} />
        </a>
      </footer>
    </div>
  )
}
