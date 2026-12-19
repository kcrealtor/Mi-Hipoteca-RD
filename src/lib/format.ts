import { CURRENCY_SYMBOL, type CurrencyCode, roundMoney } from './money'

const numberFormatter = new Intl.NumberFormat('es-DO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const compactNumberFormatter = new Intl.NumberFormat('es-DO', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatNumber(value: number, fractionDigits = 2): string {
  if (!Number.isFinite(value)) return fractionDigits === 0 ? '0' : '0.00'
  if (fractionDigits === 0) {
    return new Intl.NumberFormat('es-DO', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Math.round(value))
  }
  return numberFormatter.format(roundMoney(value))
}

export function formatMoney(value: number, currency: CurrencyCode): string {
  return `${CURRENCY_SYMBOL[currency]} ${formatNumber(value)}`
}

export function formatPercent(value: number, fractionDigits = 2): string {
  if (!Number.isFinite(value)) return '0%'
  return `${compactNumberFormatter.format(Number(value.toFixed(fractionDigits)))}%`
}

export function formatYearsMonths(totalMonths: number): string {
  const safe = Math.max(0, Math.round(totalMonths))
  const years = Math.floor(safe / 12)
  const months = safe % 12
  const yearLabel = years === 1 ? '1 año' : `${years} años`
  const monthLabel = months === 1 ? '1 mes' : `${months} meses`
  if (years === 0) return monthLabel
  if (months === 0) return yearLabel
  return `${yearLabel} y ${monthLabel}`
}

export function parseLocaleNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  const cleaned = trimmed.replace(/[^\d.,-]/g, '')
  if (!cleaned || cleaned === '-' || cleaned === '.' || cleaned === ',') return null

  const lastComma = cleaned.lastIndexOf(',')
  const lastDot = cleaned.lastIndexOf('.')
  let normalized = cleaned

  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.')
    } else {
      normalized = cleaned.replace(/,/g, '')
    }
  } else if (lastComma !== -1) {
    const parts = cleaned.split(',')
    if (parts.length === 2 && parts[1].length > 0 && parts[1].length <= 2) {
      normalized = `${parts[0].replace(/\./g, '')}.${parts[1]}`
    } else {
      normalized = cleaned.replace(/,/g, '')
    }
  } else if (lastDot !== -1) {
    const parts = cleaned.split('.')
    if (parts.length > 2) {
      normalized = cleaned.replace(/\./g, '')
    }
  }

  const value = Number(normalized)
  return Number.isFinite(value) ? value : null
}

export function formatInputNumber(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return ''
  return compactNumberFormatter.format(value)
}
