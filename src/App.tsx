import { useState } from 'react'
import { LegalFooter } from './components/LegalNotice'
import { WhatsAppBar } from './components/WhatsApp'
import { useHashRoute } from './hooks/useHashRoute'
import { AhorroPage } from './pages/AhorroPage'
import { CapacidadPage } from './pages/CapacidadPage'
import { CuotaPage } from './pages/CuotaPage'
import { HomePage } from './pages/HomePage'

export default function App() {
  const [screen, navigate] = useHashRoute()
  const [summary, setSummary] = useState<string | null>(null)

  return (
    <div className="app-shell">
      <div className="app-frame">
        <header className="topbar">
          <div className="brand-lockup">
            <p className="brand">MI HIPOTECA RD</p>
            <p className="brand-sub">Calculadora hipotecaria</p>
          </div>
          {screen !== 'home' ? (
            <button type="button" className="back-btn" onClick={() => navigate('home')}>
              Inicio
            </button>
          ) : null}
        </header>

        {screen === 'home' ? <HomePage onOpen={navigate} /> : null}
        {screen === 'cuota' ? <CuotaPage onSummaryChange={setSummary} /> : null}
        {screen === 'capacidad' ? <CapacidadPage onSummaryChange={setSummary} /> : null}
        {screen === 'ahorro' ? <AhorroPage onSummaryChange={setSummary} /> : null}
        <LegalFooter />
      </div>
      <WhatsAppBar screen={screen} summary={screen === 'home' ? null : summary} />
    </div>
  )
}
