import { useEffect, useState } from 'react'
import type { AppScreen } from '../lib/whatsapp'

function readRoute(): AppScreen {
  const raw = window.location.hash.replace(/^#\/?/, '')
  if (raw === 'cuota' || raw === 'capacidad' || raw === 'ahorro') return raw
  return 'home'
}

export function useHashRoute(): [AppScreen, (screen: AppScreen) => void] {
  const [screen, setScreen] = useState<AppScreen>(() =>
    typeof window === 'undefined' ? 'home' : readRoute(),
  )

  useEffect(() => {
    const onHashChange = () => setScreen(readRoute())
    window.addEventListener('hashchange', onHashChange)
    if (!window.location.hash) window.location.hash = '#/'
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = (next: AppScreen) => {
    window.location.hash = next === 'home' ? '#/' : `#/${next}`
    setScreen(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return [screen, navigate]
}
