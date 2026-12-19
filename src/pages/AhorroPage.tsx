import { useEffect, useMemo, useState } from 'react'
import {
  ActionButtons,
  AmortizationTable,
  BalanceChart,
  Collapsible,
  Disclaimer,
  MetricList,
  ResultHero,
} from '../components/Common'
import { MoneyField, NumberField, Segmented } from '../components/Fields'
import {
  compareExtraPayments,
  type ExtraPaymentFrequency,
  type ExtraPaymentMode,
  type ExtraPaymentPlan,
} from '../lib/extraPayments'
import { formatMoney, formatPercent, formatYearsMonths } from '../lib/format'
import { currentMonthValue, monthIndexFromMonthValue, yearsAndMonthsToMonths, type CurrencyCode } from '../lib/money'
import { shareResults } from '../lib/share'

type ExtraDraft = {
  id: string
  amount: number | null
  frequency: ExtraPaymentFrequency
  startMonth: string
  endMonth: string
}

type AhorroPageProps = {
  onSummaryChange: (summary: string | null) => void
}

const FREQUENCY_OPTIONS: Array<{ value: ExtraPaymentFrequency; label: string }> = [
  { value: 'unico', label: 'Abono único' },
  { value: 'mensual', label: 'Abono mensual' },
  { value: 'trimestral', label: 'Abono trimestral' },
  { value: 'semestral', label: 'Abono semestral' },
  { value: 'anual', label: 'Abono anual' },
]

function createExtra(): ExtraDraft {
  return {
    id: crypto.randomUUID(),
    amount: null,
    frequency: 'unico',
    startMonth: currentMonthValue(),
    endMonth: '',
  }
}

export function AhorroPage({ onSummaryChange }: AhorroPageProps) {
  const [currency, setCurrency] = useState<CurrencyCode>('DOP')
  const [balance, setBalance] = useState<number | null>(null)
  const [rate, setRate] = useState<number | null>(null)
  const [years, setYears] = useState<number | null>(null)
  const [months, setMonths] = useState<number | null>(0)
  const [extraAmount, setExtraAmount] = useState<number | null>(null)
  const [frequency, setFrequency] = useState<ExtraPaymentFrequency>('unico')
  const [startMonth, setStartMonth] = useState(currentMonthValue())
  const [endMonth, setEndMonth] = useState('')
  const [mode, setMode] = useState<ExtraPaymentMode>('A')
  const [currentPayment, setCurrentPayment] = useState<number | null>(null)
  const [moreExtras, setMoreExtras] = useState<ExtraDraft[]>([])
  const [penaltyType, setPenaltyType] = useState<'fixed' | 'percent'>('fixed')
  const [penaltyValue, setPenaltyValue] = useState<number | null>(0)
  const [rateChangeMonth, setRateChangeMonth] = useState<number | null>(null)
  const [newRate, setNewRate] = useState<number | null>(null)
  const [shareStatus, setShareStatus] = useState('')

  const remainingMonths = yearsAndMonthsToMonths(years ?? 0, months ?? 0)

  const extras = useMemo<ExtraPaymentPlan[]>(() => {
    const plans: ExtraPaymentPlan[] = []
    if (extraAmount && extraAmount > 0) {
      plans.push({
        amount: extraAmount,
        frequency,
        startMonth: monthIndexFromMonthValue(startMonth),
        endMonth: frequency !== 'unico' && endMonth ? monthIndexFromMonthValue(endMonth) : undefined,
      })
    }
    for (const extra of moreExtras) {
      if (!extra.amount || extra.amount <= 0) continue
      plans.push({
        amount: extra.amount,
        frequency: extra.frequency,
        startMonth: monthIndexFromMonthValue(extra.startMonth),
        endMonth:
          extra.frequency !== 'unico' && extra.endMonth
            ? monthIndexFromMonthValue(extra.endMonth)
            : undefined,
      })
    }
    return plans
  }, [endMonth, extraAmount, frequency, moreExtras, startMonth])

  const comparison = useMemo(() => {
    if (balance === null || rate === null || remainingMonths <= 0 || extras.length === 0) return null
    return compareExtraPayments({
      balance,
      annualRatePercent: rate,
      remainingMonths,
      scheduledPayment: currentPayment ?? undefined,
      extras,
      mode,
      penalty:
        penaltyValue && penaltyValue > 0
          ? { type: penaltyType, value: penaltyValue }
          : undefined,
      rateChange:
        rateChangeMonth && newRate !== null
          ? { fromMonth: rateChangeMonth, newAnnualRatePercent: newRate }
          : undefined,
    })
  }, [
    balance,
    currentPayment,
    extras,
    mode,
    newRate,
    penaltyType,
    penaltyValue,
    rate,
    rateChangeMonth,
    remainingMonths,
  ])

  const summary = comparison
    ? [
        `Saldo pendiente: ${formatMoney(balance ?? 0, currency)}`,
        `Tasa actual: ${formatPercent(rate ?? 0)}`,
        `Ahorro total en intereses: ${formatMoney(comparison.grossInterestSavings, currency)}`,
        comparison.totalPenalties > 0
          ? `Ahorro neto después de costos: ${formatMoney(comparison.netInterestSavings, currency)}`
          : null,
        `Intereses futuros sin abonos: ${formatMoney(comparison.baseline.totalInterest, currency)}`,
        `Intereses futuros con abonos: ${formatMoney(comparison.withExtras.totalInterest, currency)}`,
        `Tiempo ahorrado: ${formatYearsMonths(comparison.monthsSaved)}`,
        `Nueva fecha estimada de cancelación: ${comparison.withExtras.payoffLabel}`,
      ]
        .filter(Boolean)
        .join('\n')
    : null

  useEffect(() => {
    onSummaryChange(summary)
  }, [onSummaryChange, summary])

  const reset = () => {
    setCurrency('DOP')
    setBalance(null)
    setRate(null)
    setYears(null)
    setMonths(0)
    setExtraAmount(null)
    setFrequency('unico')
    setStartMonth(currentMonthValue())
    setEndMonth('')
    setMode('A')
    setCurrentPayment(null)
    setMoreExtras([])
    setPenaltyType('fixed')
    setPenaltyValue(0)
    setRateChangeMonth(null)
    setNewRate(null)
    setShareStatus('')
  }

  return (
    <section className="stack">
      <div>
        <h1>Ahorra intereses de tu hipoteca</h1>
        <p className="lead">
          Un abono a capital reduce el saldo del préstamo. No es lo mismo que adelantar mensualidades:
          adelantar cuotas solo mueve pagos en el tiempo; abonar a capital baja lo que debes.
        </p>
      </div>

      <div className="panel stack">
        <Segmented
          label="Moneda"
          value={currency}
          onChange={setCurrency}
          options={[
            { value: 'DOP', label: 'RD$' },
            { value: 'USD', label: 'US$' },
          ]}
        />
        <MoneyField
          label="Saldo pendiente actual"
          value={balance}
          onChange={setBalance}
          currency={currency}
        />
        <NumberField label="Tasa de interés actual" value={rate} onChange={setRate} suffix="%" min={0} />
        <NumberField label="Tiempo restante" value={years} onChange={setYears} suffix="años" min={0} />
        <NumberField
          label="Meses adicionales"
          value={months}
          onChange={setMonths}
          suffix="meses"
          min={0}
          max={11}
        />
        <MoneyField
          label="Monto del abono extraordinario"
          value={extraAmount}
          onChange={setExtraAmount}
          currency={currency}
        />
        <div className="field">
          <label htmlFor="frequency">Frecuencia</label>
          <select
            id="frequency"
            className="plain-select"
            value={frequency}
            onChange={(event) => setFrequency(event.target.value as ExtraPaymentFrequency)}
          >
            {FREQUENCY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="start-month">
            {frequency === 'unico' ? 'Mes del abono' : 'Mes de inicio'}
          </label>
          <input
            id="start-month"
            className="plain-select"
            type="month"
            value={startMonth}
            onChange={(event) => setStartMonth(event.target.value)}
          />
        </div>
        {frequency !== 'unico' ? (
          <div className="field">
            <label htmlFor="end-month">Mes de fin (opcional)</label>
            <input
              id="end-month"
              className="plain-select"
              type="month"
              value={endMonth}
              onChange={(event) => setEndMonth(event.target.value)}
            />
          </div>
        ) : null}

        <Segmented
          label="Modalidad de abono"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'A', label: 'A · Mantener cuota' },
            { value: 'B', label: 'B · Reducir cuota' },
          ]}
        />
        <p className="help">
          Modalidad A: mantienes la misma cuota y terminas de pagar antes. Modalidad B: el banco
          recalcula una cuota más baja y conservas el plazo restante, si esa opción está permitida.
        </p>
      </div>

      {comparison ? (
        <>
          <ResultHero
            label="Ahorro total en intereses"
            value={formatMoney(comparison.grossInterestSavings, currency)}
          />
          {comparison.totalPenalties > 0 ? (
            <MetricList
              items={[
                {
                  label: 'Ahorro bruto en intereses',
                  value: formatMoney(comparison.grossInterestSavings, currency),
                },
                {
                  label: 'Ahorro neto después de costos',
                  value: formatMoney(comparison.netInterestSavings, currency),
                },
              ]}
            />
          ) : null}
          {comparison.validation?.warnings.map((warning) => (
            <p className="warning" key={warning}>
              {warning}
            </p>
          ))}
          <MetricList
            items={[
              {
                label: 'Intereses futuros sin abonos',
                value: formatMoney(comparison.baseline.totalInterest, currency),
              },
              {
                label: 'Intereses futuros con abonos',
                value: formatMoney(comparison.withExtras.totalInterest, currency),
              },
              {
                label: 'Diferencia en intereses',
                value: formatMoney(comparison.grossInterestSavings, currency),
              },
              { label: 'Años y meses ahorrados', value: formatYearsMonths(comparison.monthsSaved) },
              {
                label: 'Nueva fecha estimada de cancelación',
                value: comparison.withExtras.payoffLabel,
              },
              {
                label: 'Total de abonos extraordinarios',
                value: formatMoney(comparison.withExtras.totalExtraPaid, currency),
              },
              {
                label: 'Total futuro pagado sin abonos',
                value: formatMoney(comparison.baseline.totalPaid, currency),
              },
              {
                label: 'Total futuro pagado con abonos',
                value: formatMoney(comparison.withExtras.totalPaid, currency),
              },
              ...(comparison.newMonthlyPayment !== null
                ? [
                    {
                      label: 'Nueva cuota mensual',
                      value: formatMoney(comparison.newMonthlyPayment ?? 0, currency),
                    },
                  ]
                : []),
            ]}
          />
          <BalanceChart
            baseline={comparison.baseline.schedule}
            withExtras={comparison.withExtras.schedule}
          />
          <Collapsible title="Tabla de amortización con abonos">
            <AmortizationTable schedule={comparison.withExtras.schedule} currency={currency} />
          </Collapsible>
        </>
      ) : (
        <p className="note">
          Completa saldo, tasa, tiempo restante y el abono extraordinario para comparar escenarios.
        </p>
      )}

      <Collapsible title="Opciones avanzadas">
        <MoneyField
          label="Cuota mensual actual de capital e intereses"
          value={currentPayment}
          onChange={setCurrentPayment}
          currency={currency}
          optional
          hint="Si la dejas vacía, estimamos la cuota con el saldo, la tasa y el plazo restante."
        />
        <div className="stack">
          <strong>Varios abonos extraordinarios</strong>
          {moreExtras.map((extra, index) => (
            <div className="extra-card" key={extra.id}>
              <MoneyField
                label={`Abono adicional ${index + 1}`}
                value={extra.amount}
                onChange={(value) =>
                  setMoreExtras((current) =>
                    current.map((item) => (item.id === extra.id ? { ...item, amount: value } : item)),
                  )
                }
                currency={currency}
              />
              <select
                className="plain-select"
                value={extra.frequency}
                onChange={(event) =>
                  setMoreExtras((current) =>
                    current.map((item) =>
                      item.id === extra.id
                        ? { ...item, frequency: event.target.value as ExtraPaymentFrequency }
                        : item,
                    ),
                  )
                }
              >
                {FREQUENCY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <input
                className="plain-select"
                type="month"
                value={extra.startMonth}
                onChange={(event) =>
                  setMoreExtras((current) =>
                    current.map((item) =>
                      item.id === extra.id ? { ...item, startMonth: event.target.value } : item,
                    ),
                  )
                }
              />
              {extra.frequency !== 'unico' ? (
                <input
                  className="plain-select"
                  type="month"
                  value={extra.endMonth}
                  onChange={(event) =>
                    setMoreExtras((current) =>
                      current.map((item) =>
                        item.id === extra.id ? { ...item, endMonth: event.target.value } : item,
                      ),
                    )
                  }
                />
              ) : null}
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setMoreExtras((current) => current.filter((item) => item.id !== extra.id))}
              >
                Quitar este abono
              </button>
            </div>
          ))}
          <button type="button" className="secondary-btn" onClick={() => setMoreExtras((current) => [...current, createExtra()])}>
            Agregar otro abono
          </button>
        </div>
        <Segmented
          label="Penalidad o comisión por abono"
          value={penaltyType}
          onChange={setPenaltyType}
          options={[
            { value: 'fixed', label: 'Monto fijo' },
            { value: 'percent', label: 'Porcentaje' },
          ]}
        />
        {penaltyType === 'fixed' ? (
          <MoneyField
            label="Penalidad por cada abono"
            value={penaltyValue}
            onChange={setPenaltyValue}
            currency={currency}
            hint="Por defecto es 0. No inventamos penalidades: escribe solo la que tu banco te haya informado."
          />
        ) : (
          <NumberField
            label="Penalidad por cada abono"
            value={penaltyValue}
            onChange={setPenaltyValue}
            suffix="%"
            min={0}
            hint="Por defecto es 0. Usa solo el porcentaje que tu banco te haya confirmado."
          />
        )}
        <NumberField
          label="Cambiar la tasa a partir del mes"
          value={rateChangeMonth}
          onChange={setRateChangeMonth}
          optional
          min={1}
          hint="Por defecto la tasa se mantiene constante. El mes 1 es el próximo pago."
        />
        <NumberField
          label="Nueva tasa anual"
          value={newRate}
          onChange={setNewRate}
          suffix="%"
          optional
          min={0}
        />
      </Collapsible>

      <ActionButtons
        onReset={reset}
        shareLabel={shareStatus || 'Compartir resultados'}
        onShare={async () => {
          if (!summary) return
          const result = await shareResults('Mi Hipoteca RD · Ahorro de intereses', summary)
          setShareStatus(result === 'copied' ? 'Resumen copiado' : 'Compartir resultados')
        }}
      />
      <Disclaimer />
    </section>
  )
}
