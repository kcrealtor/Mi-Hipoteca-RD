import { useEffect, useState } from 'react'
import { findVerifiedBankRate } from '../data/bankRates'
import {
  ActionButtons,
  AmortizationTable,
  Collapsible,
  Disclaimer,
  MetricList,
  ResultHero,
} from '../components/Common'
import { MoneyField, NumberField, Segmented } from '../components/Fields'
import { RateDateNotice } from '../components/RateDateNotice'
import { RatePicker } from '../components/RatePicker'
import { RateSources } from '../components/RateSources'
import { formatMoney, formatPercent } from '../lib/format'
import type { CurrencyCode } from '../lib/money'
import { quoteMortgage, type FinancingMode } from '../lib/mortgage'
import { shareResults } from '../lib/share'

type CuotaPageProps = {
  onSummaryChange: (summary: string | null) => void
}

export function CuotaPage({ onSummaryChange }: CuotaPageProps) {
  const [currency, setCurrency] = useState<CurrencyCode>('DOP')
  const [price, setPrice] = useState<number | null>(null)
  const [financingMode, setFinancingMode] = useState<FinancingMode>('percent')
  const [financingPercent, setFinancingPercent] = useState<number | null>(80)
  const [financingAmount, setFinancingAmount] = useState<number | null>(null)
  const [rateSource, setRateSource] = useState<'custom' | string>('custom')
  const [customRate, setCustomRate] = useState<number | null>(null)
  const [termYears, setTermYears] = useState<number | null>(null)
  const [fixedYears, setFixedYears] = useState<number | null>(null)
  const [lifeInsurance, setLifeInsurance] = useState<number | null>(null)
  const [propertyInsurance, setPropertyInsurance] = useState<number | null>(null)
  const [additionalCosts, setAdditionalCosts] = useState<number | null>(null)
  const [shareStatus, setShareStatus] = useState('')
  const [currencyNotice, setCurrencyNotice] = useState('')

  const selectedBankRate = rateSource === 'custom' ? undefined : findVerifiedBankRate(rateSource)
  const annualRate = selectedBankRate?.tasa ?? customRate
  const quote =
    price === null || annualRate === null || termYears === null
      ? null
      : quoteMortgage({
          propertyPrice: price,
          financingMode,
          financingPercent: financingPercent ?? 0,
          financingAmount: financingAmount ?? 0,
          annualRatePercent: annualRate,
          termYears,
          lifeInsuranceMonthly: lifeInsurance ?? 0,
          propertyInsuranceMonthly: propertyInsurance ?? 0,
          additionalMonthlyCosts: additionalCosts ?? 0,
        })

  const summary = quote
    ? [
        `Precio: ${formatMoney(quote.propertyPrice, currency)}`,
        `Monto financiado: ${formatMoney(quote.financedAmount, currency)}`,
        `Inicial requerida: ${formatMoney(quote.downPayment, currency)}`,
        `Tasa anual: ${formatPercent(quote.annualRatePercent)}`,
        `Plazo: ${termYears} años`,
        `Cuota mensual estimada: ${formatMoney(quote.monthlyPayment, currency)}`,
        `Total de intereses proyectados: ${formatMoney(quote.totalInterest, currency)}`,
        `Total pagado al banco: ${formatMoney(quote.totalPaidToBank, currency)}`,
      ].join('\n')
    : null

  useEffect(() => {
    onSummaryChange(summary)
  }, [onSummaryChange, summary])

  const reset = () => {
    setCurrency('DOP')
    setPrice(null)
    setFinancingMode('percent')
    setFinancingPercent(80)
    setFinancingAmount(null)
    setRateSource('custom')
    setCustomRate(null)
    setTermYears(null)
    setFixedYears(null)
    setLifeInsurance(null)
    setPropertyInsurance(null)
    setAdditionalCosts(null)
    setShareStatus('')
    setCurrencyNotice('')
  }

  return (
    <section className="stack">
      <div>
        <h1>Calcula tu cuota hipotecaria</h1>
        <p className="lead">
          Completa el precio, cuánto quieres financiar, la tasa y el plazo. El resultado se actualiza
          solo.
        </p>
      </div>

      <div className="panel stack">
        <Segmented
          label="Moneda"
          value={currency}
          onChange={(value) => {
            setCurrency(value)
            if (selectedBankRate && selectedBankRate.moneda !== 'UNSPECIFIED' && selectedBankRate.moneda !== value) {
              setRateSource('custom')
              setCustomRate(selectedBankRate.tasa)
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
        <MoneyField label="Precio de la propiedad" value={price} onChange={setPrice} currency={currency} />
        <Segmented
          label="¿Cómo quieres indicar el financiamiento?"
          value={financingMode}
          onChange={setFinancingMode}
          options={[
            { value: 'percent', label: 'Porcentaje' },
            { value: 'amount', label: 'Monto' },
          ]}
        />
        {financingMode === 'percent' ? (
          <NumberField
            label="Porcentaje a financiar"
            value={financingPercent}
            onChange={setFinancingPercent}
            suffix="%"
            min={1}
            max={100}
            hint="El resto es la inicial que aportarías al comprar."
          />
        ) : (
          <MoneyField
            label="Monto a financiar"
            value={financingAmount}
            onChange={setFinancingAmount}
            currency={currency}
          />
        )}

        <RatePicker
          currency={currency}
          rateSource={rateSource}
          customRate={customRate}
          selectId="bank-rate-cuota"
          onRateSourceChange={(value) => {
            setRateSource(value)
            setCurrencyNotice('')
          }}
          onCustomRateChange={(value) => {
            setCustomRate(value)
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
          hint="Es el tiempo total para pagar la hipoteca, no el período de tasa fija."
        />
      </div>

      {quote ? (
        <>
          <ResultHero label="Cuota mensual estimada" value={formatMoney(quote.monthlyPayment, currency)} />
          <MetricList
            items={[
              { label: 'Monto financiado', value: formatMoney(quote.financedAmount, currency) },
              { label: 'Inicial requerida', value: formatMoney(quote.downPayment, currency) },
              {
                label: 'Total de intereses proyectados',
                value: formatMoney(quote.totalInterest, currency),
              },
              { label: 'Total pagado al banco', value: formatMoney(quote.totalPaidToBank, currency) },
            ]}
          />
          <RateDateNotice selectedRate={selectedBankRate} usingCustomRate={customRate !== null} />
        </>
      ) : (
        <p className="note">Completa precio, financiamiento, tasa y plazo para ver tu cuota estimada.</p>
      )}

      <Collapsible title="Opciones avanzadas">
        <NumberField
          label="Período de tasa fija"
          value={fixedYears}
          onChange={setFixedYears}
          suffix="años"
          optional
          min={0}
          hint="Es el tiempo en que la tasa se mantiene igual. No es el plazo total del préstamo. Esta calculadora usa la tasa indicada para todo el plazo, salvo que el banco te informe un cambio."
        />
        {fixedYears !== null && termYears !== null && fixedYears > termYears ? (
          <p className="warning">El período de tasa fija no puede ser mayor que el plazo total del préstamo.</p>
        ) : null}
        {fixedYears !== null ? (
          <p className="help">
            Durante {fixedYears} {fixedYears === 1 ? 'año' : 'años'} la tasa podría mantenerse fija.
            Después, el banco podría ajustarla. Eso no cambia por sí solo el plazo total de{' '}
            {termYears ?? '—'} años.
          </p>
        ) : null}
        <MoneyField
          label="Seguro de vida"
          value={lifeInsurance}
          onChange={setLifeInsurance}
          currency={currency}
          optional
          hint="Monto mensual, si ya lo conoces. Se suma a la cuota estimada."
        />
        <MoneyField
          label="Seguro de propiedad"
          value={propertyInsurance}
          onChange={setPropertyInsurance}
          currency={currency}
          optional
          hint="Monto mensual del seguro de la vivienda, si aplica."
        />
        <MoneyField
          label="Gastos adicionales"
          value={additionalCosts}
          onChange={setAdditionalCosts}
          currency={currency}
          optional
          hint="Otros cargos mensuales conocidos, como manejo o mantenimiento cobrado con la cuota."
        />
      </Collapsible>

      {quote ? (
        <Collapsible title="Tabla de amortización">
          <p className="help">
            La amortización muestra cómo cada pago se divide entre intereses y capital. Al inicio,
            una parte mayor se va a intereses.
          </p>
          <AmortizationTable schedule={quote.schedule} currency={currency} />
        </Collapsible>
      ) : null}

      <ActionButtons
        onReset={reset}
        shareLabel={shareStatus || 'Compartir resultados'}
        onShare={async () => {
          if (!summary) return
          const result = await shareResults('Mi Hipoteca RD · Cuota hipotecaria', summary)
          setShareStatus(result === 'copied' ? 'Resumen copiado' : 'Compartir resultados')
        }}
      />
      <RateSources />
      <Disclaimer />
    </section>
  )
}
