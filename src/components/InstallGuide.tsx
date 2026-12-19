import { useState } from 'react'
import { useInstallPrompt } from '../hooks/useInstallPrompt'

export function InstallGuide() {
  const { canPromptInstall, installed, install, isIos } = useInstallPrompt()
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('')

  if (installed) return null

  return (
    <>
      <div className="install-row">
        {canPromptInstall ? (
          <button
            type="button"
            className="primary-btn"
            onClick={async () => {
              const accepted = await install()
              setStatus(accepted ? 'Listo: la app se está instalando.' : 'Puedes instalarla cuando quieras.')
            }}
          >
            Instalar app
          </button>
        ) : null}
        <button
          type="button"
          className="ghost-btn"
          onClick={() => {
            setOpen(true)
            document.body.classList.add('modal-open')
          }}
        >
          Instalar en tu teléfono
        </button>
      </div>
      {status ? <p className="help">{status}</p> : null}
      {open ? (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="install-title">
          <div className="sheet">
            <h2 id="install-title">Instalar en tu teléfono</h2>
            <p className="help">
              Así puedes abrir MI HIPOTECA RD desde la pantalla de inicio, como una app.
            </p>
            <div className="install-steps">
              <section>
                <strong>Android (Chrome)</strong>
                <ol>
                  <li>Toca el menú de Chrome (los tres puntos).</li>
                  <li>Elige “Instalar app” o “Agregar a la pantalla principal”.</li>
                  <li>Confirma. También puedes usar el botón Instalar app si aparece.</li>
                </ol>
              </section>
              <section>
                <strong>iPhone (Safari)</strong>
                <ol>
                  <li>Abre esta página en Safari, no dentro de otra app.</li>
                  <li>Toca Compartir (el cuadrado con la flecha hacia arriba).</li>
                  <li>Elige “Agregar a pantalla de inicio” y confirma.</li>
                </ol>
              </section>
            </div>
            {isIos ? (
              <p className="note">En iPhone, la instalación se hace desde Safari con Agregar a pantalla de inicio.</p>
            ) : null}
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                setOpen(false)
                document.body.classList.remove('modal-open')
              }}
            >
              Cerrar
            </button>
          </div>
        </div>
      ) : null}
    </>
  )
}
