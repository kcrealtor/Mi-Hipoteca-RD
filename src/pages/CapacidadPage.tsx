import { useEffect, useMemo, useState } from 'react'
import {
  ActionButtons,
  Collapsible,
  Disclaimer,
  MetricList,
  ResultHero,
} from '../components/Common'
import { MoneyField, NumberField, Segmented } from '../components/Fields'
import { RateDateNotice } from '../components/RateDateNotice'
import { RatePicker } from '../components/RatePicker'
import { RateSources } from '../components/RateSources'
import { findVerifiedBankRate } from '../data/bankRates'
import { calculateCapacity, DEFAULT_ASSUMPTIONS, type Nationality } from '../lib/capacity'
import { formatMoney, formatPercent } from '../lib/format'
import type { CurrencyCode } from '../lib/money'
import { shareResults } from '../lib/share'

type CapacidadPageProps = {
  onSummaryChange: (summary: string | null) => void
}

export function CapacidadPage({ onSummaryChange }: CapacidadPageProps) {
  const [nationality, setNationality] = useState<Nationality>('dominicano')
  const [currency, setCurrency] = useState<CurrencyCode>('DOP')
  const [income, setIncome] = useState<number | null>(null)
  const [additionalIncome, setAdditionalIncome] = useState<number | null>(null)
  const [coApplicantIncome, setCoApplicantIncome] = useState<number | null>(null)
  const [otherDebts, setOtherDebts] = useState<number | null>(null)
  const [rateSource, setRateSource] = useState('custom')
  const [rate, setRate] = useState<number | null>(null)
  const [termYears, setTermYears] = useState<number | null>(null)
  const [savings, setSavings] = useState<number | null>(null)
  const [financingPercent, setFinancingPercent] = useState<number | null>(80)
  const [downPaymentPercent, setDownPaymentPercent] = useState<number | null>(20)
  const [debtRatio, setDebtRatio] = useState<number | null>(40)
  const [recurring, setRecurring] = useState<number | null>(null)
  const [shareStatus, setShareStatus] = useState('')
  const [currencyNotice, setCurrencyNotice] = useState('')

  const applyNationality = (next: Nationality) => {
    setNationality(next)
    setFinancingPercent(DEFAULT_ASSUMPTIONS[next].financingPercent)
    setDownPaymentPercent(DEFAULT_ASSUMPTIONS[next].downPaymentPercent)
  }

  const selectedBankRate = rateSource === 'custom' ? undefined : findVerifiedBankRate(rateSource)
  const annualRate = selectedBankRate?.tasa ?? rate

  const result = useMemo(() => {
    if (income === null || otherDebts === null || annualRate === null || termYears === null) return null
    return calculateCapacity({
      nationality,
      monthlyIncome: income,
      additionalIncome: additionalIncome ?? 0,
      coApplicantIncome: coApplicantIncome ?? 0,
      otherDebts,
      annualRatePercent: annualRate,
      termYears,
      savingsForDownPayment: savings ?? undefined,
      assumptions: {
        financingPercent: financingPercent ?? DEFAULT_ASSUMPTIONS[nationality].financingPercent,
        downPaymentPercent: downPaymentPercent ?? DEFAULT_ASSUMPTIONS[nationality].downPaymentPercent,
        debtRatioPercent: debtRatio ?? 40,
        recurringCharges: recurring ?? 0,
      },
    })
  }, [
    additionalIncome,
    coApplicantIncome,
    debtRatio,
    downPaymentPercent,
    financingPercent,
    income,
    nationality,
    annualRate,
    otherDebts,
    recurring,
    savings,
    termYears,
  ])

  const summary = result
    ? [
        `Nacionalidad: ${nationality === 'dominicano' ? 'Dominicano' : 'Extranjero'}`,
        `Ingresos considerados: ${formatMoney(result.totalIncome, currency)}`,
        `Cuota mensual disponible: ${formatMoney(result.availableMonthlyPayment, currency)}`,
        `Monto estimado a financiar: ${formatMoney(result.estimatedFinancing, currency)}`,
        `Precio de propiedad accesible: ${formatMoney(result.accessiblePrice, currency)}`,
        `Inicial necesaria: ${formatMoney(result.downPaymentNeeded, currency)}`,
        `Límite que gobierna: ${result.governingLimit}`,
      ].join('\n')
    : null

  useEffect(() => {
    onSummaryChange(summary)
  }, [onSummaryChange, summary])

  const reset = () => {
    setNationality('dominicano')
    setCurrency('DOP')
    setIncome(null)
    setAdditionalIncome(null)
    setCoApplicantIncome(null)
    setOtherDebts(null)
    setRateSource('custom')
    setRate(null)
    setTermYears(null)
    setSavings(null)
    setFinancingPercent(80)
    setDownPaymentPercent(20)
    setDebtRatio(40)
    setRecurring(null)
    setShareStatus('')
    setCurrencyNotice('')
  }

  return (
    <section className="stack">
      <div>
        <h1>¿Cuánto puedo comprar?</h1>
        <p className="lead">
          Esta calculadora estima una capacidad de compra orientativa. No es una aprobación del
          banco.
        </p>
      </div>

      <div className="panel stack">
        <Segmented
          label="Nacionalidad"
          value={nationality}
          onChange={applyNationality}
          options={[
            { value: 'dominicano', label: 'Dominicano' },
            { value: 'extranjero', label: 'Extranjero' },
          ]}
        />
        <Segmented
          label="Moneda"
          value={currency}
          onChange={(value) => {
            setCurrency(value)
            if (selectedBankRate && selectedBankRate.moneda !== 'UNSPECIFIED' && selectedBankRate.moneda !== value) {
              setRateSource('custom')
              setRate(selectedBankRate.tasa)
              setCurrencyNotice(
                'Cambiaste de moneda. Conservamos el número de la tasa anterior como tasa personalizada. Elige otra tasa verificada o confirma la tuya.',
              )
            } else {
              setCurrencyNotice('')
            }
          }}
          options={[
            { value: 'DOP', label: 'RD$' },
            { value: 'USD', label: 'US$' },
          ]}
        />
        <MoneyField
          label="Ingresos mensuales"
          value={income}
          onChange={setIncome}
          currency={currency}
          hint="Suma lo que recibes al mes de forma habitual."
        />
        <MoneyField
          label="Cuotas mensuales de otras deudas"
          value={otherDebts}
          onChange={setOtherDebts}
          currency={currency}
          hint="Préstamos, tarjetas u otras cuotas que ya pagas cada mes. Si no tienes, escribe 0."
        />
        <RatePicker
          currency={currency}
          rateSource={rateSource}
          customRate={rate}
          selectId="bank-rate-capacidad"
          onRateSourceChange={(value) => {
            setRateSource(value)
            setCurrencyNotice('')
          }}
          onCustomRateChange={(value) => {
            setRate(value)
            setCurrencyNotice('')
          }}
        />
        {currencyNotice ? <p className="warning">{currencyNotice}</p> : null}
        <NumberField
          label="Plazo del préstamo"
          value={termYears}
          onChange={setTermYears}
          suffix="años"
          min={1}
          max={40}
        />
        <MoneyField
          label="Ingresos adicionales"
          value={additionalIncome}
          onChange={setAdditionalIncome}
          currency={currency}
          optional
        />
        <MoneyField
          label="Ingresos del cosolicitante"
          value={coApplicantIncome}
          onChange={setCoApplicantIncome}
          currency={currency}
          optional
        />
        <MoneyField
          label="Ahorros disponibles para la inicial"
          value={savings}
          onChange={setSavings}
          currency={currency}
          optional
          hint="Si los indicas, también calculamos el precio máximo según esa inicial."
        />
      </div>

      {result ? (
        <>
          <ResultHero
            label="Cuota mensual estimada disponible"
            value={formatMoney(result.availableMonthlyPayment, currency)}
          />
          {result.paymentClamped ? <p className="warning">{result.explanation}</p> : null}
          <MetricList
            items={[
              {
                label: 'Monto estimado que podría financiar',
                value: formatMoney(result.estimatedFinancing, currency),
              },
              {
                label: 'Precio de propiedad al que podría acceder',
                value: formatMoney(result.accessiblePrice, currency),
              },
              {
                label: 'Monto de inicial necesario',
                value: formatMoney(result.downPaymentNeeded, currency),
              },
              {
                label: 'Total de ingresos considerados',
                value: formatMoney(result.totalIncome, currency),
              },
            ]}
          />
          {result.savingsLimitedPrice !== null ? (
            <div className="limit-banner">
              Capacidad limitada por la inicial disponible:{' '}
              {formatMoney(result.savingsLimitedPrice, currency)}. Límite que gobierna:{' '}
              {result.governingLimit === 'inicial' ? 'la inicial' : 'los ingresos'}.
            </div>
          ) : null}
          {!result.paymentClamped ? <p className="help">{result.explanation}</p> : null}
          <RateDateNotice selectedRate={selectedBankRate} usingCustomRate={rate !== null} />
        </>
      ) : (
        <p className="note">
          Completa ingresos, otras deudas, tasa y plazo para ver una capacidad orientativa.
        </p>
      )}

      <Collapsible title="Opciones avanzadas">
        <p className="note">
          Estos porcentajes son escenarios referenciales, no políticas universales de los bancos.
          Puedes editarlos para probar otro supuesto.
        </p>
        <NumberField
          label="Porcentaje de financiamiento"
          value={financingPercent}
          onChange={(value) => {
            setFinancingPercent(value)
            if (value !== null) setDownPaymentPercent(Math.max(0, 100 - value))
          }}
          suffix="%"
          min={1}
          max={100}
          hint={
            nationality === 'dominicano'
              ? 'Referencia habitual de partida: 80% financiamiento / 20% inicial.'
              : 'Referencia habitual de partida: 70% financiamiento / 30% inicial.'
          }
        />
        <NumberField
          label="Porcentaje de inicial"
          value={downPaymentPercent}
          onChange={setDownPaymentPercent}
          suffix="%"
          min={0}
          max={99}
        />
        <NumberField
          label="Porcentaje de endeudamiento orientativo"
          value={debtRatio}
          onChange={setDebtRatio}
          suffix="%"
          min={1}
          max={80}
          hint="Punto de partida: 40% de los ingresos mensuales computables."
        />
        <MoneyField
          label="Cargos recurrentes conocidos"
          value={recurring}
          onChange={setRecurring}
          currency={currency}
          optional
        />
        <p className="help">
          Financiamiento de referencia: {formatPercent(financingPercent ?? 0)} · Inicial:{' '}
          {formatPercent(downPaymentPercent ?? 0)} · Endeudamiento:{' '}
          {formatPercent(debtRatio ?? 0)}.
        </p>
      </Collapsible>

      <ActionButtons
        onReset={reset}
        shareLabel={shareStatus || 'Compartir resultados'}
        onShare={async () => {
          if (!summary) return
          const resultShare = await shareResults('Mi Hipoteca RD · Capacidad de compra', summary)
          setShareStatus(resultShare === 'copied' ? 'Resumen copiado' : 'Compartir resultados')
        }}
      />
      <RateSources />
      <Disclaimer />
    </section>
  )
}
