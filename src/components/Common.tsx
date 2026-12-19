import type { ReactNode } from 'react'
import type { AmortizationRow } from '../lib/mortgage'
import { groupScheduleByYear } from '../lib/mortgage'
import { formatMoney } from '../lib/format'
import type { CurrencyCode } from '../lib/money'
import { useState } from 'react'

export function Disclaimer() {
  return (
    <aside className="disclaimer">
      <strong>Resultados estimados</strong>
      <p>
        Esta herramienta es educativa. Los números son aproximados y no constituyen una oferta,
        precalificación ni garantía de aprobación de ningún banco o entidad financiera. Consulta
        Términos, Condiciones y Aviso Legal para el detalle completo.
      </p>
    </aside>
  )
}

export function Collapsible({
  title,
  children,
  defaultOpen = false,
}: {
  title: string
  children: ReactNode
  defaultOpen?: boolean
}) {
  return (
    <details className="collapsible" open={defaultOpen}>
      <summary>{title}</summary>
      <div className="body">{children}</div>
    </details>
  )
}

export function ResultHero({ label, value }: { label: string; value: string }) {
  return (
    <section className="hero-result">
      <p>{label}</p>
      <strong>{value}</strong>
    </section>
  )
}

export function MetricList({
  items,
}: {
  items: Array<{ label: string; value: string }>
}) {
  return (
    <div className="result-card metric-list">
      {items.map((item) => (
        <div className="metric" key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
    </div>
  )
}

export function ActionButtons({
  onReset,
  onShare,
  shareLabel,
}: {
  onReset: () => void
  onShare: () => void
  shareLabel: string
}) {
  return (
    <div className="actions">
      <button type="button" className="secondary-btn" onClick={onReset}>
        Reiniciar
      </button>
      <button type="button" className="primary-btn" onClick={onShare}>
        {shareLabel}
      </button>
    </div>
  )
}

export function AmortizationTable({
  schedule,
  currency,
}: {
  schedule: AmortizationRow[]
  currency: CurrencyCode
}) {
  const [view, setView] = useState<'mensual' | 'anual'>('anual')
  const annual = groupScheduleByYear(schedule)
  const rows = view === 'anual' ? annual : schedule

  return (
    <div className="table-card">
      <SegmentedView view={view} onChange={setView} />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{view === 'anual' ? 'Año' : 'Mes'}</th>
              <th>Saldo inicial</th>
              <th>Intereses</th>
              <th>Pago</th>
              <th>Capital</th>
              <th>Abono</th>
              <th>Saldo final</th>
            </tr>
          </thead>
          <tbody>
            {view === 'anual'
              ? annual.map((row) => (
                  <tr key={row.year}>
                    <td>{row.year}</td>
                    <td>{formatMoney(row.initialBalance, currency)}</td>
                    <td>{formatMoney(row.interest, currency)}</td>
                    <td>{formatMoney(row.ordinaryPayment, currency)}</td>
                    <td>{formatMoney(row.principalPaid, currency)}</td>
                    <td>{formatMoney(row.extraPayment, currency)}</td>
                    <td>{formatMoney(row.finalBalance, currency)}</td>
                  </tr>
                ))
              : schedule.map((row) => (
                  <tr key={row.period}>
                    <td>{row.period}</td>
                    <td>{formatMoney(row.initialBalance, currency)}</td>
                    <td>{formatMoney(row.interest, currency)}</td>
                    <td>{formatMoney(row.ordinaryPayment, currency)}</td>
                    <td>{formatMoney(row.principalPaid, currency)}</td>
                    <td>{formatMoney(row.extraPayment, currency)}</td>
                    <td>{formatMoney(row.finalBalance, currency)}</td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 ? <p className="help">Completa los datos para ver la tabla.</p> : null}
    </div>
  )
}

function SegmentedView({
  view,
  onChange,
}: {
  view: 'mensual' | 'anual'
  onChange: (view: 'mensual' | 'anual') => void
}) {
  return (
      <div className="segmented table-view-toggle" style={{ marginBottom: 12 }}>
      <button
        type="button"
        className={`chip ${view === 'anual' ? 'active' : ''}`}
        onClick={() => onChange('anual')}
      >
        Vista anual
      </button>
      <button
        type="button"
        className={`chip ${view === 'mensual' ? 'active' : ''}`}
        onClick={() => onChange('mensual')}
      >
        Vista mensual
      </button>
    </div>
  )
}

export function BalanceChart({
  baseline,
  withExtras,
}: {
  baseline: AmortizationRow[]
  withExtras: AmortizationRow[]
}) {
  const width = 640
  const height = 240
  const pad = 28
  const maxMonths = Math.max(baseline.length, withExtras.length, 1)
  const maxBalance = Math.max(
    baseline[0]?.initialBalance ?? 0,
    withExtras[0]?.initialBalance ?? 0,
    1,
  )

  const toPoints = (rows: AmortizationRow[]) => {
    const points = [{ x: pad, y: height - pad }]
    const startBalance = rows[0]?.initialBalance ?? 0
    points[0] = {
      x: pad,
      y: pad + (1 - startBalance / maxBalance) * (height - pad * 2),
    }
    rows.forEach((row, index) => {
      const x = pad + ((index + 1) / maxMonths) * (width - pad * 2)
      const y = pad + (1 - row.finalBalance / maxBalance) * (height - pad * 2)
      points.push({ x, y })
    })
    return points.map((point) => `${point.x},${point.y}`).join(' ')
  }

  return (
    <div className="chart-card">
      <strong>Comparación del saldo</strong>
      <p className="help">La línea dorada muestra cómo baja el saldo cuando haces abonos a capital.</p>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Comparación de saldos">
        <polyline
          fill="none"
          stroke="#141414"
          strokeWidth="3"
          points={toPoints(baseline)}
        />
        <polyline
          fill="none"
          stroke="#C5A059"
          strokeWidth="3"
          points={toPoints(withExtras)}
        />
      </svg>
      <div className="legend">
        <span>
          <i style={{ background: '#141414' }} />
          Sin abonos
        </span>
        <span>
          <i style={{ background: '#C5A059' }} />
          Con abonos
        </span>
      </div>
    </div>
  )
}
