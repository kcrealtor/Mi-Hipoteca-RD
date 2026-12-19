import type { BankRate } from '../data/bankRates'

export const CUSTOM_RATE_NOTICE =
  'Este cálculo está realizado considerando una tasa personalizada ingresada por el usuario.'

const MONTHS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

export function formatSpanishLongDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return isoDate.trim()

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const monthName = MONTHS_ES[month - 1]
  if (!monthName || day < 1 || day > 31) return isoDate.trim()

  return `${day} de ${monthName} de ${year}`
}

export function vigenciaDiffersFromVerification(rate: Pick<BankRate, 'fechaVigencia' | 'fechaVerificacion'>): boolean {
  return rate.fechaVigencia.trim() !== rate.fechaVerificacion.trim()
}

export function buildVerifiedRateNotice(
  rate: Pick<BankRate, 'entidad' | 'fechaVerificacion' | 'fechaVigencia'>,
): string {
  const verifiedOn = formatSpanishLongDate(rate.fechaVerificacion)
  const base = `Este cálculo está realizado considerando las tasas actualizadas al ${verifiedOn}`
  if (!vigenciaDiffersFromVerification(rate)) return `${base}.`
  return `${base}. Vigencia informada por ${rate.entidad}: ${rate.fechaVigencia}.`
}
