import { useDebounce } from '../../hooks/useDebounce.js'
import { memo, useRef, useEffect } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { useMediaQuery } from '../../hooks/useMediaQuery.js'
export const BallFlight = memo(function BallFlight({ banner, hero = false }) {
  const active = useMediaQuery(
    hero
      ? '(prefers-reduced-motion: no-preference)'
      : '(min-width: 700px) and (prefers-reduced-motion: no-preference)'
  )
  const ready = useDebounce(active, 180)
  const canvas = useRef(null)
  const { scrollYProgress } = useScroll({ target: banner, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['0%', hero ? '34%' : '78%'])
  const x = useTransform(scrollYProgress, [0, 1], ['0%', hero ? '-22%' : '-65%'])
  useEffect(() => {
    if (!active || !ready) return
    const node = canvas.current
    const context = node.getContext('webgl2', { alpha: true, antialias: true })
    if (!context) return
    let cancelled = false,
      dispose
    import('../../assets/animations/cricketBall.js')
      .then(({ mountBall }) => {
        if (!cancelled) dispose = mountBall(node, context, hero)
      })
      .catch(() => {
        /* The stadium illustration stands alone on unsupported devices. */
      })
    return () => {
      cancelled = true
      dispose?.()
    }
  }, [active, ready, hero])
  return (
    active && (
      <motion.div className="flight" aria-hidden="true" style={{ x, y }}>
        <motion.canvas
          ref={canvas}
          initial={{ opacity: 0, x: 120, scale: 0.45 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        />
      </motion.div>
    )
  )
})
