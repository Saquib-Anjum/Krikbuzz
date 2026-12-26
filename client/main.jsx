import { Landing } from './pages/Landing.jsx'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { MainLayout } from './components/layout/MainLayout.jsx'

import './styles/globals.css'
createRoot(document.getElementById('root')).render(
  <MotionConfig reducedMotion="user">
    {location.pathname === '/' ? <Landing /> : <MainLayout />}
  </MotionConfig>
)
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js').catch(() => console.warn('Offline shell unavailable'))
