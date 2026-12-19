import { useState } from 'react'
import {
  buildWhatsAppUrl,
  composeWhatsAppMessage,
  type AppScreen,
} from '../lib/whatsapp'

export function WhatsAppBar({
  screen,
  summary,
}: {
  screen: AppScreen
  summary: string | null
}) {
  const [open, setOpen] = useState(false)
  const [includeSummary, setIncludeSummary] = useState(false)

  const openWhatsApp = (withSummary: boolean) => {
    const text = composeWhatsAppMessage(screen, summary, withSummary)
    window.open(buildWhatsAppUrl(text), '_blank', 'noopener,noreferrer')
  }

  return (
    <>
      <div className="whatsapp-bar">
        <button
          type="button"
          className="whatsapp-btn"
          onClick={() => {
            if (screen === 'home') {
              openWhatsApp(false)
              return
            }
            setIncludeSummary(false)
            setOpen(true)
            document.body.classList.add('modal-open')
          }}
        >
          Solicita una asesoría personalizada
        </button>
      </div>
      {open ? (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="wa-title">
          <div className="sheet">
            <h2 id="wa-title">Antes de abrir WhatsApp</h2>
            <p className="help">
              Tus datos financieros no se envían solos. Tú decides si quieres incluir el resumen de
              esta simulación en el mensaje.
            </p>
            <label className="check-row">
              <input
                type="checkbox"
                checked={includeSummary}
                onChange={(event) => setIncludeSummary(event.target.checked)}
              />
              <span>Incluir el resumen de mi simulación en el mensaje</span>
            </label>
            <div className="sheet-actions">
              <button
                type="button"
                className="primary-btn"
                onClick={() => {
                  openWhatsApp(includeSummary)
                  setOpen(false)
                  document.body.classList.remove('modal-open')
                }}
              >
                Continuar a WhatsApp
              </button>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => {
                  setOpen(false)
                  document.body.classList.remove('modal-open')
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
