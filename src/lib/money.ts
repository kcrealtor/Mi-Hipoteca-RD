export type CurrencyCode = 'DOP' | 'USD'

export const CURRENCY_SYMBOL: Record<CurrencyCode, string> = {
  DOP: 'RD$',
  USD: 'US$',
}

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function clampNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0
  return value
}

export function nearlyEqual(a: number, b: number, tolerance = 0.01): boolean {
  return Math.abs(a - b) <= tolerance
}

export function monthlyRateFromAnnualPercent(annualPercent: number): number {
  if (!Number.isFinite(annualPercent) || annualPercent <= 0) return 0
  return annualPercent / 100 / 12
}

export function yearsAndMonthsToMonths(years: number, months: number): number {
  const y = Number.isFinite(years) ? Math.max(0, Math.floor(years)) : 0
  const m = Number.isFinite(months) ? Math.max(0, Math.floor(months)) : 0
  return y * 12 + m
}

export function splitMonths(totalMonths: number): { years: number; months: number } {
  const safe = Math.max(0, Math.floor(totalMonths))
  return { years: Math.floor(safe / 12), months: safe % 12 }
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth() + months, 1)
  return result
}

export function formatMonthYear(date: Date): string {
  return new Intl.DateTimeFormat('es-DO', { month: 'long', year: 'numeric' }).format(date)
}

export function currentMonthValue(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${date.getFullYear()}-${month}`
}

export function monthIndexFromMonthValue(monthValue: string, from = new Date()): number {
  const match = /^(\d{4})-(\d{2})$/.exec(monthValue)
  if (!match) return 1
  const year = Number(match[1])
  const month = Number(match[2])
  if (!year || month < 1 || month > 12) return 1
  const fromIndex = from.getFullYear() * 12 + from.getMonth()
  const targetIndex = year * 12 + (month - 1)
  return Math.max(1, targetIndex - fromIndex + 1)
}
