import { describe, expect, it } from 'vitest'
import {
  compareExtraPayments,
  extraAmountForMonth,
  simulateLoan,
  validateScheduledPayment,
  type ExtraPaymentFrequency,
} from '../src/lib/extraPayments'
import { monthlyPayment } from '../src/lib/mortgage'

const baseLoan = {
  balance: 1_800_000,
  annualRatePercent: 12,
  remainingMonths: 180,
}

describe('extra payment frequencies', () => {
  const frequencies: ExtraPaymentFrequency[] = [
    'unico',
    'mensual',
    'trimestral',
    'semestral',
    'anual',
  ]

  it('places extras on the expected months for all five frequencies', () => {
    expect(extraAmountForMonth([{ amount: 10_000, frequency: 'unico', startMonth: 3 }], 3)).toBe(10_000)
    expect(extraAmountForMonth([{ amount: 10_000, frequency: 'unico', startMonth: 3 }], 4)).toBe(0)

    expect(extraAmountForMonth([{ amount: 5_000, frequency: 'mensual', startMonth: 2, endMonth: 4 }], 1)).toBe(0)
    expect(extraAmountForMonth([{ amount: 5_000, frequency: 'mensual', startMonth: 2, endMonth: 4 }], 2)).toBe(5_000)
    expect(extraAmountForMonth([{ amount: 5_000, frequency: 'mensual', startMonth: 2, endMonth: 4 }], 4)).toBe(5_000)
    expect(extraAmountForMonth([{ amount: 5_000, frequency: 'mensual', startMonth: 2, endMonth: 4 }], 5)).toBe(0)

    expect(extraAmountForMonth([{ amount: 8_000, frequency: 'trimestral', startMonth: 1 }], 1)).toBe(8_000)
    expect(extraAmountForMonth([{ amount: 8_000, frequency: 'trimestral', startMonth: 1 }], 4)).toBe(8_000)
    expect(extraAmountForMonth([{ amount: 8_000, frequency: 'trimestral', startMonth: 1 }], 2)).toBe(0)

    expect(extraAmountForMonth([{ amount: 8_000, frequency: 'semestral', startMonth: 1 }], 7)).toBe(8_000)
    expect(extraAmountForMonth([{ amount: 8_000, frequency: 'anual', startMonth: 1 }], 13)).toBe(8_000)
    expect(extraAmountForMonth([{ amount: 8_000, frequency: 'anual', startMonth: 1 }], 12)).toBe(0)
  })

  it('saves interest for every frequency in Mode A', () => {
    for (const frequency of frequencies) {
      const comparison = compareExtraPayments({
        ...baseLoan,
        extras: [{ amount: 25_000, frequency, startMonth: 1 }],
        mode: 'A',
      })
      expect(comparison.grossInterestSavings).toBeGreaterThan(0)
      expect(comparison.withExtras.totalInterest).toBeLessThan(comparison.baseline.totalInterest)
      expect(comparison.withExtras.finalBalance).toBe(0)
    }
  })
})

describe('Mode A vs Mode B', () => {
  it('Mode A keeps the contractual payment and shortens the term', () => {
    const payment = monthlyPayment(baseLoan.balance, baseLoan.annualRatePercent, baseLoan.remainingMonths)
    const comparison = compareExtraPayments({
      ...baseLoan,
      extras: [{ amount: 15_000, frequency: 'mensual', startMonth: 1 }],
      mode: 'A',
    })

    expect(comparison.withExtras.startingPayment).toBe(payment)
    expect(comparison.monthsSaved).toBeGreaterThan(0)
    expect(comparison.withExtras.monthsUsed).toBeLessThan(comparison.baseline.monthsUsed)
    const mid = comparison.withExtras.schedule[5]
    expect(mid?.ordinaryPayment).toBe(payment)
  })

  it('Mode B reduces the monthly payment and keeps the remaining term', () => {
    const comparison = compareExtraPayments({
      ...baseLoan,
      extras: [{ amount: 200_000, frequency: 'unico', startMonth: 1 }],
      mode: 'B',
    })

    expect(comparison.withExtras.monthsUsed).toBe(baseLoan.remainingMonths)
    expect(comparison.newMonthlyPayment).not.toBeNull()
    expect(comparison.newMonthlyPayment ?? 0).toBeLessThan(comparison.baseline.startingPayment)
    expect(comparison.newMonthlyPayment ?? 0).toBeGreaterThan(0)
    expect(comparison.newMonthlyPayment ?? 0).toBeLessThan(comparison.withExtras.endingPayment)
    expect(comparison.grossInterestSavings).toBeGreaterThan(0)
  })
})

describe('multiple extras, final payment and non-negative balance', () => {
  it('applies several extras with different amounts and dates', () => {
    const comparison = compareExtraPayments({
      ...baseLoan,
      extras: [
        { amount: 50_000, frequency: 'unico', startMonth: 2 },
        { amount: 10_000, frequency: 'trimestral', startMonth: 3, endMonth: 18 },
      ],
      mode: 'A',
    })

    expect(comparison.withExtras.totalExtraPaid).toBeGreaterThan(50_000)
    expect(comparison.grossInterestSavings).toBeGreaterThan(0)
    expect(comparison.withExtras.schedule.some((row) => row.period === 2 && row.extraPayment === 50_000)).toBe(
      true,
    )
  })

  it('never allows a negative balance and caps an oversized extra payment', () => {
    const simulation = simulateLoan({
      balance: 40_000,
      annualRatePercent: 10,
      remainingMonths: 24,
      extras: [{ amount: 500_000, frequency: 'unico', startMonth: 1 }],
      mode: 'A',
    })

    expect(simulation.finalBalance).toBe(0)
    expect(simulation.paidOff).toBe(true)
    for (const row of simulation.schedule) {
      expect(row.finalBalance).toBeGreaterThanOrEqual(0)
      expect(row.extraPayment).toBeLessThanOrEqual(row.initialBalance)
    }
    const last = simulation.schedule.at(-1)
    expect((last?.ordinaryPayment ?? 0) + (last?.extraPayment ?? 0)).toBeLessThanOrEqual(
      roundUp(last?.initialBalance ?? 0, last?.interest ?? 0),
    )
  })

  it('adjusts the final ordinary payment so it never exceeds remaining balance plus interest', () => {
    const simulation = simulateLoan({
      balance: 12_345.67,
      annualRatePercent: 9.4,
      remainingMonths: 7,
    })
    const last = simulation.schedule.at(-1)
    expect(last?.finalBalance).toBe(0)
    expect(last?.ordinaryPayment).toBe(roundMoneySafe((last?.initialBalance ?? 0) + (last?.interest ?? 0)))
  })
})

describe('payment validation', () => {
  it('warns when the current payment does not cover monthly interest', () => {
    const validation = validateScheduledPayment({
      balance: 1_000_000,
      annualRatePercent: 12,
      remainingMonths: 120,
      payment: 5_000,
    })
    expect(validation.coversInterest).toBe(false)
    expect(validation.warnings[0]).toMatch(/no cubre los intereses/i)
  })

  it('warns when the current payment is inconsistent with balance, term and rate', () => {
    const expected = monthlyPayment(1_000_000, 12, 120)
    const validation = validateScheduledPayment({
      balance: 1_000_000,
      annualRatePercent: 12,
      remainingMonths: 120,
      payment: expected + 8_000,
    })
    expect(validation.coversInterest).toBe(true)
    expect(validation.consistent).toBe(false)
    expect(validation.warnings[0]).toMatch(/no coincide/i)
  })

  it('accepts a payment that matches the formula', () => {
    const expected = monthlyPayment(900_000, 11, 96)
    const validation = validateScheduledPayment({
      balance: 900_000,
      annualRatePercent: 11,
      remainingMonths: 96,
      payment: expected,
    })
    expect(validation.coversInterest).toBe(true)
    expect(validation.consistent).toBe(true)
    expect(validation.warnings).toHaveLength(0)
  })
})

describe('penalties and rate changes', () => {
  it('separates gross interest savings from net savings after penalties', () => {
    const withoutPenalty = compareExtraPayments({
      ...baseLoan,
      extras: [{ amount: 20_000, frequency: 'anual', startMonth: 1 }],
      mode: 'A',
    })
    const withPenalty = compareExtraPayments({
      ...baseLoan,
      extras: [{ amount: 20_000, frequency: 'anual', startMonth: 1 }],
      mode: 'A',
      penalty: { type: 'fixed', value: 1_500 },
    })

    expect(withPenalty.grossInterestSavings).toBe(withoutPenalty.grossInterestSavings)
    expect(withPenalty.totalPenalties).toBeGreaterThan(0)
    expect(withPenalty.netInterestSavings).toBe(
      roundMoneySafe(withPenalty.grossInterestSavings - withPenalty.totalPenalties),
    )
    expect(withPenalty.netInterestSavings).toBeLessThan(withPenalty.grossInterestSavings)
  })

  it('applies a percentage penalty on each extra payment', () => {
    const comparison = compareExtraPayments({
      balance: 600_000,
      annualRatePercent: 10,
      remainingMonths: 36,
      extras: [{ amount: 10_000, frequency: 'mensual', startMonth: 1, endMonth: 3 }],
      mode: 'A',
      penalty: { type: 'percent', value: 2 },
    })
    expect(comparison.totalPenalties).toBe(600)
  })

  it('recomputes the path when the rate changes from a given month', () => {
    const constant = simulateLoan({
      ...baseLoan,
      remainingMonths: 60,
    })
    const changed = simulateLoan({
      ...baseLoan,
      remainingMonths: 60,
      rateChange: { fromMonth: 13, newAnnualRatePercent: 16 },
    })

    expect(changed.schedule[12]?.annualRatePercent).toBe(16)
    expect(changed.totalInterest).toBeGreaterThan(constant.totalInterest)
    expect(changed.finalBalance).toBe(0)
  })

  it('still compares extra-payment savings under a rate-change scenario', () => {
    const comparison = compareExtraPayments({
      ...baseLoan,
      remainingMonths: 72,
      extras: [{ amount: 30_000, frequency: 'semestral', startMonth: 1 }],
      mode: 'A',
      rateChange: { fromMonth: 25, newAnnualRatePercent: 14 },
    })
    expect(comparison.grossInterestSavings).toBeGreaterThan(0)
    expect(comparison.withExtras.schedule.some((row) => row.annualRatePercent === 14)).toBe(true)
  })
})

describe('zero-rate extra payments', () => {
  it('saves no interest at 0% but can still shorten the term in Mode A', () => {
    const comparison = compareExtraPayments({
      balance: 120_000,
      annualRatePercent: 0,
      remainingMonths: 24,
      extras: [{ amount: 10_000, frequency: 'unico', startMonth: 1 }],
      mode: 'A',
    })
    expect(comparison.baseline.totalInterest).toBe(0)
    expect(comparison.withExtras.totalInterest).toBe(0)
    expect(comparison.monthsSaved).toBeGreaterThan(0)
  })
})

function roundMoneySafe(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function roundUp(balance: number, interest: number): number {
  return roundMoneySafe(balance + interest)
}
