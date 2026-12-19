import { describe, expect, it } from 'vitest'
import { calculateCapacity, DEFAULT_ASSUMPTIONS } from '../src/lib/capacity'
import { maxPrincipalFromPayment, monthlyPayment } from '../src/lib/mortgage'
import { roundMoney } from '../src/lib/money'

describe('calculateCapacity', () => {
  it('uses 80/20 defaults for Dominican applicants and 70/30 for foreigners', () => {
    expect(DEFAULT_ASSUMPTIONS.dominicano.financingPercent).toBe(80)
    expect(DEFAULT_ASSUMPTIONS.dominicano.downPaymentPercent).toBe(20)
    expect(DEFAULT_ASSUMPTIONS.extranjero.financingPercent).toBe(70)
    expect(DEFAULT_ASSUMPTIONS.extranjero.downPaymentPercent).toBe(30)

    const local = calculateCapacity({
      nationality: 'dominicano',
      monthlyIncome: 80_000,
      otherDebts: 5_000,
      annualRatePercent: 12,
      termYears: 20,
    })
    const foreign = calculateCapacity({
      nationality: 'extranjero',
      monthlyIncome: 80_000,
      otherDebts: 5_000,
      annualRatePercent: 12,
      termYears: 20,
    })

    expect(local?.financingPercent).toBe(80)
    expect(foreign?.financingPercent).toBe(70)
    expect(local?.downPaymentPercent).toBe(20)
    expect(foreign?.downPaymentPercent).toBe(30)
    expect(local?.maxFinancingByIncome).toBe(foreign?.maxFinancingByIncome)
    expect(foreign?.downPaymentNeeded).toBeGreaterThan(local?.downPaymentNeeded ?? 0)
  })

  it('adds optional income and applies the 40% orientation ratio', () => {
    const result = calculateCapacity({
      nationality: 'dominicano',
      monthlyIncome: 50_000,
      additionalIncome: 10_000,
      coApplicantIncome: 20_000,
      otherDebts: 4_000,
      annualRatePercent: 11,
      termYears: 15,
    })

    expect(result?.totalIncome).toBe(80_000)
    expect(result?.availableMonthlyPayment).toBe(28_000)
    const expectedCapital = maxPrincipalFromPayment(28_000, 11, 180)
    expect(result?.maxFinancingByIncome).toBe(expectedCapital)
    expect(result?.accessiblePriceByIncome).toBe(roundMoney(expectedCapital / 0.8))
  })

  it('clamps available payment at zero and explains the result', () => {
    const result = calculateCapacity({
      nationality: 'dominicano',
      monthlyIncome: 30_000,
      otherDebts: 20_000,
      annualRatePercent: 12,
      termYears: 20,
    })

    expect(result?.availableMonthlyPayment).toBe(0)
    expect(result?.paymentClamped).toBe(true)
    expect(result?.maxFinancingByIncome).toBe(0)
    expect(result?.explanation).toMatch(/cuota disponible/i)
  })

  it('supports a 0% rate with payment times months', () => {
    const result = calculateCapacity({
      nationality: 'dominicano',
      monthlyIncome: 100_000,
      otherDebts: 0,
      annualRatePercent: 0,
      termYears: 10,
    })

    expect(result?.availableMonthlyPayment).toBe(40_000)
    expect(result?.maxFinancingByIncome).toBe(4_800_000)
  })

  it('lets editable assumptions change financing and debt ratio', () => {
    const result = calculateCapacity({
      nationality: 'extranjero',
      monthlyIncome: 60_000,
      otherDebts: 0,
      annualRatePercent: 9,
      termYears: 20,
      assumptions: {
        financingPercent: 60,
        downPaymentPercent: 40,
        debtRatioPercent: 35,
        recurringCharges: 1_000,
      },
    })

    expect(result?.availableMonthlyPayment).toBe(20_000)
    expect(result?.financingPercent).toBe(60)
    expect(result?.downPaymentPercent).toBe(40)
  })

  it('shows when income is the governing limit', () => {
    const result = calculateCapacity({
      nationality: 'dominicano',
      monthlyIncome: 70_000,
      otherDebts: 0,
      annualRatePercent: 12,
      termYears: 20,
      savingsForDownPayment: 5_000_000,
    })

    expect(result?.governingLimit).toBe('ingresos')
    expect(result?.savingsLimitedPrice).toBe(25_000_000)
    expect(result?.accessiblePrice).toBe(result?.accessiblePriceByIncome)
  })

  it('shows when available down payment is the governing limit', () => {
    const incomeOnly = calculateCapacity({
      nationality: 'dominicano',
      monthlyIncome: 120_000,
      otherDebts: 0,
      annualRatePercent: 10,
      termYears: 20,
    })
    const limited = calculateCapacity({
      nationality: 'dominicano',
      monthlyIncome: 120_000,
      otherDebts: 0,
      annualRatePercent: 10,
      termYears: 20,
      savingsForDownPayment: 200_000,
    })

    expect(incomeOnly?.accessiblePriceByIncome).toBeGreaterThan(1_000_000)
    expect(limited?.savingsLimitedPrice).toBe(1_000_000)
    expect(limited?.governingLimit).toBe('inicial')
    expect(limited?.accessiblePrice).toBe(1_000_000)
    expect(limited?.estimatedFinancing).toBe(800_000)
    expect(limited?.downPaymentNeeded).toBe(200_000)
    expect(limited?.estimatedMonthlyPayment).toBe(monthlyPayment(800_000, 10, 240))
  })

  it('uses 30% down payment for foreigners when savings limit the purchase', () => {
    const result = calculateCapacity({
      nationality: 'extranjero',
      monthlyIncome: 150_000,
      otherDebts: 0,
      annualRatePercent: 8,
      termYears: 15,
      savingsForDownPayment: 90_000,
    })

    expect(result?.savingsLimitedPrice).toBe(300_000)
    expect(result?.governingLimit).toBe('inicial')
    expect(result?.estimatedFinancing).toBe(210_000)
  })
})
