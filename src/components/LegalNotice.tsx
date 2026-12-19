import { useState } from 'react'

const LEGAL_SECTIONS = [
  {
    title: 'Carácter orientativo y de análisis de inversión',
    body: 'Los cálculos son exclusivamente un ejercicio de análisis de inversión y orientación financiera; no sustituyen cotizaciones, estados ni datos reales emitidos por una entidad financiera.',
  },
  {
    title: 'Sin preaprobación ni precalificación oficial',
    body: 'Ningún resultado constituye una oferta bancaria, compromiso de crédito, preaprobación ni precalificación oficial por parte de ningún banco ni de Karen Corcino.',
  },
  {
    title: 'Exclusión de asesoría legal, fiscal o financiera vinculante',
    body: 'La información tiene carácter meramente informativo y educativo; se recomienda confirmar todas las condiciones directamente con la entidad financiera elegida y con asesores legales o fiscales calificados.',
  },
  {
    title: 'Limitación de responsabilidad',
    body: 'Ni Karen Corcino ni Mi Hipoteca RD asumen responsabilidad por decisiones de compra, financiamiento, inversión o abonos tomadas con base en estas estimaciones, ni por variaciones posteriores en tasas de interés, políticas de crédito, seguros, impuestos, tasaciones, comisiones, penalidades o gastos de cierre.',
  },
  {
    title: 'Fuentes de tasas y ausencia de afiliación bancaria',
    body: 'Las tasas referenciales provienen de publicaciones públicas oficiales de entidades financieras y reguladores en la fecha de verificación indicada, pueden cambiar sin previo aviso y no implican afiliación, patrocinio ni representación oficial de ningún banco.',
  },
  {
    title: 'Privacidad y no almacenamiento de datos',
    body: 'Los cálculos se realizan localmente en el dispositivo del usuario; la aplicación no almacena datos personales ni financieros en servidores sin consentimiento expreso, y cualquier envío de información por WhatsApp es estrictamente voluntario.',
  },
  {
    title: 'Aceptación de términos y marco referencial',
    body: 'El uso de la aplicación implica la aceptación íntegra de estos Términos, Condiciones y Aviso Legal bajo el marco referencial de la República Dominicana.',
  },
]

export function LegalFooter() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <footer className="legal-footer">
        <button
          type="button"
          className="legal-link"
          onClick={() => {
            setOpen(true)
            document.body.classList.add('modal-open')
          }}
        >
          Términos, Condiciones y Aviso Legal
        </button>
      </footer>
      {open ? (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="legal-title">
          <div className="sheet legal-sheet">
            <h2 id="legal-title">Términos, Condiciones y Aviso Legal</h2>
            <p className="help">Mi Hipoteca RD · Karen Corcino</p>
            <div className="legal-body">
              {LEGAL_SECTIONS.map((section) => (
                <section key={section.title}>
                  <h3>{section.title}</h3>
                  <p>{section.body}</p>
                </section>
              ))}
            </div>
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
