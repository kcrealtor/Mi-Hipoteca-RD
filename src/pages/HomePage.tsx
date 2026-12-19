import { InstallGuide } from '../components/InstallGuide'
import { RateSources } from '../components/RateSources'

type HomePageProps = {
  onOpen: (screen: 'cuota' | 'capacidad' | 'ahorro') => void
}

export function HomePage({ onOpen }: HomePageProps) {
  return (
    <section>
      <div className="hero-copy">
        <h1>Entiende tu hipoteca, sin complicaciones.</h1>
        <p>
          Tres herramientas claras para estimar tu cuota, saber hasta dónde podrías comprar y ver
          cuánto podrías ahorrar si abonas a capital.
        </p>
      </div>
      <div className="card-grid">
        <button type="button" className="home-card" onClick={() => onOpen('cuota')}>
          <span className="home-icon" aria-hidden="true">
            <HomeIcon />
          </span>
          <span>
            <strong>Calcula tu cuota hipotecaria</strong>
            <span>Estima el pago mensual, la inicial y el total de intereses.</span>
          </span>
        </button>
        <button type="button" className="home-card" onClick={() => onOpen('capacidad')}>
          <span className="home-icon" aria-hidden="true">
            <WalletIcon />
          </span>
          <span>
            <strong>¿Cuánto puedo comprar?</strong>
            <span>Calcula una capacidad de compra orientativa según tus ingresos.</span>
          </span>
        </button>
        <button type="button" className="home-card" onClick={() => onOpen('ahorro')}>
          <span className="home-icon" aria-hidden="true">
            <SavingsIcon />
          </span>
          <span>
            <strong>Ahorra intereses de tu hipoteca</strong>
            <span>Simula abonos extraordinarios a capital y compara escenarios.</span>
          </span>
        </button>
      </div>
      <div style={{ marginTop: 16 }}>
        <InstallGuide />
      </div>
      <div style={{ marginTop: 16 }}>
        <RateSources />
      </div>
      <aside className="disclaimer" style={{ marginTop: 16 }}>
        <strong>Sin registro y sin guardar tus datos</strong>
        <p>
          Los cálculos se hacen en tu teléfono. No pedimos cuenta ni almacenamos ingresos, deudas o
          resultados. Las cifras son estimados, no una aprobación bancaria.
        </p>
      </aside>
    </section>
  )
}

function HomeIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
      <path d="M4 11.5 12 5l8 6.5V20H4v-8.5Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10 20v-6h4v6" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function WalletIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
      <rect x="3" y="6" width="18" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="16.5" cy="14.5" r="1.2" fill="currentColor" />
    </svg>
  )
}

function SavingsIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
      <path d="M5 16c0-4 3-8 7-8s7 3.2 7 7.2c0 2.2-1.4 3.8-3.2 3.8H8.4C6.5 19 5 17.6 5 16Z" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 8V5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 19.5V21M15 19.5V21" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}
