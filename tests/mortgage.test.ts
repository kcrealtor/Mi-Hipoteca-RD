import { describe, expect, it } from 'vitest'
import {
  buildStandardSchedule,
  maxPrincipalFromPayment,
  monthlyPayment,
  quoteMortgage,
  resolveFinancedAmount,
  summarizeSchedule,
} from '../src/lib/mortgage'
import { roundMoney } from '../src/lib/money'

function independentPayment(principal: number, annualPercent: number, months: number): number {
  if (annualPercent === 0) return roundMoney(principal / months)
  const r = annualPercent / 100 / 12
  const factor = (1 + r) ** months
  return roundMoney((principal * r * factor) / (factor - 1))
}

describe('monthlyPayment', () => {
  it('matches the standard amortization formula for several amounts, rates and terms', () => {
    const cases = [
      { principal: 1_000_000, rate: 12, years: 20 },
      { principal: 2_500_000, rate: 9.5, years: 15 },
      { principal: 85_000, rate: 7.25, years: 30 },
      { principal: 450_000, rate: 14, years: 10 },
      { principal: 3_200_000, rate: 11.75, years: 25 },
    ]

    for (const item of cases) {
      const months = item.years * 12
      expect(monthlyPayment(item.principal, item.rate, months)).toBe(
        independentPayment(item.principal, item.rate, months),
      )
    }
  })

  it('uses principal divided by months when the rate is 0%', () => {
    expect(monthlyPayment(1_200_000, 0, 240)).toBe(5_000)
    expect(monthlyPayment(90_000, 0, 36)).toBe(2_500)
  })

  it('returns 0 for empty or invalid principal or term', () => {
    expect(monthlyPayment(0, 12, 120)).toBe(0)
    expect(monthlyPayment(100_000, 12, 0)).toBe(0)
    expect(monthlyPayment(-10, 12, 12)).toBe(0)
  })
})

describe('maxPrincipalFromPayment', () => {
  it('inverts the monthly payment formula', () => {
    const principal = 1_750_000
    const rate = 10.5
    const months = 180
    const payment = monthlyPayment(principal, rate, months)
    const recovered = maxPrincipalFromPayment(payment, rate, months)
    expect(Math.abs(recovered - principal)).toBeLessThan(2)
  })

  it('uses payment times months when the rate is 0%', () => {
    expect(maxPrincipalFromPayment(4_000, 0, 120)).toBe(480_000)
  })
})

describe('resolveFinancedAmount', () => {
  it('computes financing from a percentage', () => {
    expect(resolveFinancedAmount(5_000_000, 'percent', 80, 0)).toEqual({
      financedAmount: 4_000_000,
      downPayment: 1_000_000,
      financingPercent: 80,
    })
  })

  it('computes financing from an explicit amount and never exceeds the price', () => {
    expect(resolveFinancedAmount(3_000_000, 'amount', 0, 2_100_000)).toEqual({
      financedAmount: 2_100_000,
      downPayment: 900_000,
      financingPercent: 70,
    })
    expect(resolveFinancedAmount(1_000_000, 'amount', 0, 1_500_000).financedAmount).toBe(1_000_000)
  })
})

describe('quoteMortgage', () => {
  it('returns the highlighted payment and secondary totals', () => {
    const quote = quoteMortgage({
      propertyPrice: 6_000_000,
      financingMode: 'percent',
      financingPercent: 80,
      financingAmount: 0,
      annualRatePercent: 12,
      termYears: 20,
    })

    expect(quote).not.toBeNull()
    expect(quote?.financedAmount).toBe(4_800_000)
    expect(quote?.downPayment).toBe(1_200_000)
    expect(quote?.monthlyPrincipalAndInterest).toBe(independentPayment(4_800_000, 12, 240))
    expect(quote?.monthlyPayment).toBe(quote?.monthlyPrincipalAndInterest)
    expect(quote?.totalInterest).toBeGreaterThan(0)
    expect(quote?.totalPaidToBank).toBe(roundMoney(4_800_000 + (quote?.totalInterest ?? 0)))
  })

  it('adds insurance and extra monthly costs to the estimated payment', () => {
    const quote = quoteMortgage({
      propertyPrice: 200_000,
      financingMode: 'percent',
      financingPercent: 70,
      financingAmount: 0,
      annualRatePercent: 8,
      termYears: 15,
      lifeInsuranceMonthly: 25,
      propertyInsuranceMonthly: 18,
      additionalMonthlyCosts: 10,
    })

    expect(quote?.monthlyInsuranceAndCosts).toBe(53)
    expect(quote?.monthlyPayment).toBe(roundMoney((quote?.monthlyPrincipalAndInterest ?? 0) + 53))
  })

  it('works at a 0% rate', () => {
    const quote = quoteMortgage({
      propertyPrice: 1_200_000,
      financingMode: 'amount',
      financingPercent: 0,
      financingAmount: 1_200_000,
      annualRatePercent: 0,
      termYears: 10,
    })

    expect(quote?.monthlyPayment).toBe(10_000)
    expect(quote?.totalInterest).toBe(0)
    expect(quote?.totalPaidToBank).toBe(1_200_000)
  })
})

describe('standard amortization schedule', () => {
  it('never produces a negative balance and adjusts the final payment', () => {
    const schedule = buildStandardSchedule(250_000, 11, 84)
    expect(schedule.length).toBe(84)
    expect(schedule.at(-1)?.finalBalance).toBe(0)
    for (const row of schedule) {
      expect(row.finalBalance).toBeGreaterThanOrEqual(0)
      expect(row.ordinaryPayment).toBeLessThanOrEqual(roundMoney(row.initialBalance + row.interest) + 0.001)
    }
    const totals = summarizeSchedule(schedule)
    expect(totals.totalOrdinaryPaid).toBe(roundMoney(250_000 + totals.totalInterest))
  })
})
