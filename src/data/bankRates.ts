/**
 * Tasas hipotecarias de referencia verificadas para República Dominicana.
 *
 * REGLA: no inventar tasas, promociones, fechas ni URLs.
 * Los registros salen de `verified-bank-rates.json`, consultado el 2026-12-19
 * contra fuentes oficiales. La tasa personalizada siempre está disponible.
 */

import verifiedBankRates from './verified-bank-rates.json'

export type RateCurrency = 'DOP' | 'USD'
export type RateCurrencyScope = RateCurrency | 'UNSPECIFIED'

export type BankRate = {
  entidad: string
  moneda: RateCurrencyScope
  monedaFuente: string
  tasa: number
  tipoTasa: string
  periodoFijo: string
  fechaVigencia: string
  fechaVerificacion: string
  enlaceOficial: string
  textoFuente: string
  nota?: string
  paginaIndice?: string
  documentoDirecto?: string
  caveats: string[]
}

export type EntityWithoutPublicRate = {
  entidad: string
  estado: string
  enlacesRevisados: string[]
  motivo: string
}

export const RATE_VERIFICATION_DATE = verifiedBankRates.fechaVerificacion
export const RATE_WARNING = verifiedBankRates.advertencia
export const RATE_METHODOLOGY = verifiedBankRates.metodologia

function currencyScope(entidad: string, monedaFuente: string): RateCurrencyScope {
  if (monedaFuente === 'RD$') return 'DOP'
  if (monedaFuente === 'US$') return 'USD'
  if (entidad === 'Banco Popular Dominicano') return 'DOP'
  return 'UNSPECIFIED'
}

function caveatsFor(record: (typeof verifiedBankRates.tasasVerificadas)[number]): string[] {
  const caveats: string[] = []

  if (record.entidad === 'Banco Popular Dominicano') {
    caveats.push(
      'La moneda de Banco Popular se infiere como RD$: la fuente no la indica junto a la tasa, y el producto no está rotulado en dólares.',
    )
  }

  if (
    record.entidad.startsWith('Superintendencia de Bancos') ||
    record.entidad.startsWith('Banco Central de la República Dominicana')
  ) {
    caveats.push(
      'Esta cifra es un promedio del sistema, no una tasa ofrecida por un banco a un cliente.',
    )
  }

  if (record.entidad.includes('La Nacional')) {
    caveats.push(
      'El PDF de Asociación La Nacional tiene una discrepancia en el Anexo I. Confirma la tasa con la entidad antes de usarla.',
    )
  }

  if (record.nota) caveats.push(record.nota)
  return caveats
}

export const bankRates: BankRate[] = verifiedBankRates.tasasVerificadas.map((record) => ({
  entidad: record.entidad,
  moneda: currencyScope(record.entidad, record.moneda),
  monedaFuente: record.moneda,
  tasa: record.tasa,
  tipoTasa: record.tipoTasa,
  periodoFijo: record.periodoFijo,
  fechaVigencia: record.fechaVigencia,
  fechaVerificacion: record.fechaVerificacion,
  enlaceOficial: record.enlaceOficial,
  textoFuente: record.textoFuente,
  nota: 'nota' in record ? record.nota : undefined,
  paginaIndice: 'paginaIndice' in record ? record.paginaIndice : undefined,
  documentoDirecto: 'documentoDirecto' in record ? record.documentoDirecto : undefined,
  caveats: caveatsFor(record),
}))

export const entitiesWithoutPublicRate: EntityWithoutPublicRate[] =
  verifiedBankRates.entidadesSinTasaPublica.map((record) => ({
    entidad: record.entidad,
    estado: record.estado,
    enlacesRevisados: record.enlacesRevisados,
    motivo: record.motivo,
  }))

export function rateId(rate: BankRate): string {
  return `${rate.entidad}|${rate.monedaFuente}|${rate.tasa}`
}

export function isVerifiedBankRate(rate: BankRate): boolean {
  return (
    rate.entidad.trim().length > 0 &&
    (rate.moneda === 'DOP' || rate.moneda === 'USD' || rate.moneda === 'UNSPECIFIED') &&
    Number.isFinite(rate.tasa) &&
    rate.tasa > 0 &&
    rate.tipoTasa.trim().length > 0 &&
    rate.periodoFijo.trim().length > 0 &&
    rate.fechaVigencia.trim().length > 0 &&
    rate.fechaVerificacion.trim().length > 0 &&
    /^https?:\/\//.test(rate.enlaceOficial.trim())
  )
}

export function rateMatchesCurrency(rate: BankRate, currency: RateCurrency): boolean {
  if (rate.moneda === 'UNSPECIFIED') return true
  return rate.moneda === currency
}

export function getVerifiedBankRates(currency?: RateCurrency): BankRate[] {
  return bankRates.filter((rate) => {
    if (!isVerifiedBankRate(rate)) return false
    if (currency && !rateMatchesCurrency(rate, currency)) return false
    return true
  })
}

export function findVerifiedBankRate(id: string): BankRate | undefined {
  return bankRates.find((rate) => rateId(rate) === id)
}
