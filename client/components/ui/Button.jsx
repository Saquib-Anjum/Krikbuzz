import { motion } from 'motion/react'
export function Button(props) {
  return <motion.button type="button" whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} {...props} />
}
