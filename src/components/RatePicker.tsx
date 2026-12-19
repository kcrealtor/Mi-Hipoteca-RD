import {
  RATE_VERIFICATION_DATE,
  RATE_WARNING,
  findVerifiedBankRate,
  getVerifiedBankRates,
  rateId,
  type BankRate,
} from '../data/bankRates'
import { formatPercent } from '../lib/format'
import type { CurrencyCode } from '../lib/money'
import { NumberField } from './Fields'

type RatePickerProps = {
  currency: CurrencyCode
  rateSource: string
  customRate: number | null
  onRateSourceChange: (value: string) => void
  onCustomRateChange: (value: number | null) => void
  selectId: string
}

export function RatePicker({
  currency,
  rateSource,
  customRate,
  onRateSourceChange,
  onCustomRateChange,
  selectId,
}: RatePickerProps) {
  const verifiedRates = getVerifiedBankRates(currency)
  const selected = rateSource === 'custom' ? undefined : findVerifiedBankRate(rateSource)
  const visibleSelected =
    selected && verifiedRates.some((rate) => rateId(rate) === rateId(selected)) ? selected : undefined

  return (
    <>
      <div className="field">
        <label htmlFor={selectId}>Tasa de referencia verificada</label>
        <select
          id={selectId}
          className="plain-select"
          value={visibleSelected ? rateId(visibleSelected) : 'custom'}
          onChange={(event) => onRateSourceChange(event.target.value)}
        >
          <option value="custom">Tasa personalizada</option>
          {verifiedRates.map((rate) => (
            <option key={rateId(rate)} value={rateId(rate)}>
              {rate.entidad} · {formatPercent(rate.tasa)} · {currencyLabel(rate)}
            </option>
          ))}
        </select>
        <small className="help">
          Puedes elegir una tasa verificada al {RATE_VERIFICATION_DATE} o escribir la tuya. Las tasas
          sin moneda indicada o los promedios del sistema aparecen en RD$ y US$.
        </small>
      </div>

      {visibleSelected ? <RateDetails rate={visibleSelected} /> : null}

      <NumberField
        label="Tasa de interés anual"
        value={visibleSelected ? visibleSelected.tasa : customRate}
        onChange={(value) => {
          onRateSourceChange('custom')
          onCustomRateChange(value)
        }}
        suffix="%"
        min={0}
        hint="Es el costo anual del préstamo. Si el banco te dio una tasa, escríbela aquí."
      />
      <p className="note">{RATE_WARNING}</p>
    </>
  )
}

export function RateDetails({ rate }: { rate: BankRate }) {
  return (
    <div className="rate-details">
      <strong>{rate.entidad}</strong>
      <p>
        Tasa: {formatPercent(rate.tasa)} · Tipo: {rate.tipoTasa}
      </p>
      <p>Moneda en la fuente: {rate.monedaFuente}</p>
      <p>
        Período de tasa fija: {rate.periodoFijo}. Esto no es el plazo total del préstamo.
      </p>
      <p>Vigencia: {rate.fechaVigencia}</p>
      <p>Fecha de verificación: {rate.fechaVerificacion}</p>
      <p>Texto de la fuente: {rate.textoFuente}</p>
      <p>
        <a href={rate.enlaceOficial} target="_blank" rel="noreferrer">
          Fuente oficial
        </a>
        {rate.paginaIndice ? (
          <>
            {' · '}
            <a href={rate.paginaIndice} target="_blank" rel="noreferrer">
              Página índice
            </a>
          </>
        ) : null}
      </p>
      {rate.documentoDirecto ? <p>{rate.documentoDirecto}</p> : null}
      {rate.caveats.map((caveat) => (
        <p className="warning" key={caveat}>
          {caveat}
        </p>
      ))}
    </div>
  )
}

function currencyLabel(rate: BankRate): string {
  if (rate.moneda === 'DOP') return 'RD$'
  if (rate.moneda === 'USD') return 'US$'
  return 'moneda no especificada / promedio'
}
