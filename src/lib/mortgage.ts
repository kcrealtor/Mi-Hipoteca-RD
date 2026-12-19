import {
  clampNonNegative,
  monthlyRateFromAnnualPercent,
  roundMoney,
} from './money'

export type FinancingMode = 'percent' | 'amount'

export type MortgageQuoteInput = {
  propertyPrice: number
  financingMode: FinancingMode
  financingPercent: number
  financingAmount: number
  annualRatePercent: number
  termYears: number
  lifeInsuranceMonthly?: number
  propertyInsuranceMonthly?: number
  additionalMonthlyCosts?: number
}

export type AmortizationRow = {
  period: number
  year: number
  monthInYear: number
  initialBalance: number
  interest: number
  ordinaryPayment: number
  principalPaid: number
  extraPayment: number
  penalty: number
  finalBalance: number
  annualRatePercent: number
}

export type AnnualAmortizationRow = {
  year: number
  initialBalance: number
  interest: number
  ordinaryPayment: number
  principalPaid: number
  extraPayment: number
  penalty: number
  finalBalance: number
}

export type MortgageQuote = {
  propertyPrice: number
  financedAmount: number
  downPayment: number
  financingPercent: number
  annualRatePercent: number
  termMonths: number
  monthlyPrincipalAndInterest: number
  monthlyInsuranceAndCosts: number
  monthlyPayment: number
  totalInterest: number
  totalPaidToBank: number
  totalInsuranceAndCosts: number
  schedule: AmortizationRow[]
}

export function monthlyPayment(
  principal: number,
  annualRatePercent: number,
  months: number,
): number {
  const balance = clampNonNegative(principal)
  const term = Math.floor(months)
  if (balance <= 0 || term <= 0) return 0

  const rate = monthlyRateFromAnnualPercent(annualRatePercent)
  if (rate === 0) return roundMoney(balance / term)

  const factor = (1 + rate) ** term
  return roundMoney((balance * rate * factor) / (factor - 1))
}

export function maxPrincipalFromPayment(
  payment: number,
  annualRatePercent: number,
  months: number,
): number {
  const installment = clampNonNegative(payment)
  const term = Math.floor(months)
  if (installment <= 0 || term <= 0) return 0

  const rate = monthlyRateFromAnnualPercent(annualRatePercent)
  if (rate === 0) return roundMoney(installment * term)

  return roundMoney((installment * (1 - (1 + rate) ** -term)) / rate)
}

export function resolveFinancedAmount(
  propertyPrice: number,
  mode: FinancingMode,
  financingPercent: number,
  financingAmount: number,
): { financedAmount: number; downPayment: number; financingPercent: number } {
  const price = clampNonNegative(propertyPrice)
  if (price <= 0) {
    return { financedAmount: 0, downPayment: 0, financingPercent: 0 }
  }

  let financed = 0
  if (mode === 'percent') {
    const percent = Math.min(100, Math.max(0, financingPercent))
    financed = roundMoney((price * percent) / 100)
  } else {
    financed = roundMoney(Math.min(price, clampNonNegative(financingAmount)))
  }

  const downPayment = roundMoney(price - financed)
  const percent = price > 0 ? roundMoney((financed / price) * 100) : 0
  return { financedAmount: financed, downPayment, financingPercent: percent }
}

export function buildStandardSchedule(
  principal: number,
  annualRatePercent: number,
  months: number,
  scheduledPayment?: number,
): AmortizationRow[] {
  const rows: AmortizationRow[] = []
  let balance = roundMoney(clampNonNegative(principal))
  const term = Math.floor(months)
  if (balance <= 0 || term <= 0) return rows

  const payment =
    scheduledPayment && scheduledPayment > 0
      ? roundMoney(scheduledPayment)
      : monthlyPayment(balance, annualRatePercent, term)
  const rate = monthlyRateFromAnnualPercent(annualRatePercent)

  for (let period = 1; period <= term && balance > 0; period += 1) {
    const initialBalance = balance
    const interest = roundMoney(initialBalance * rate)
    const amountDue = roundMoney(initialBalance + interest)
    const isLastScheduled = period === term
    const ordinaryPayment =
      isLastScheduled || payment >= amountDue ? amountDue : Math.min(payment, amountDue)
    const principalPaid = roundMoney(Math.min(initialBalance, ordinaryPayment - interest))
    balance = roundMoney(Math.max(0, initialBalance - principalPaid))

    rows.push({
      period,
      year: Math.ceil(period / 12),
      monthInYear: ((period - 1) % 12) + 1,
      initialBalance,
      interest,
      ordinaryPayment: roundMoney(ordinaryPayment),
      principalPaid,
      extraPayment: 0,
      penalty: 0,
      finalBalance: balance,
      annualRatePercent,
    })
  }

  return rows
}

export function summarizeSchedule(schedule: AmortizationRow[]): {
  totalInterest: number
  totalOrdinaryPaid: number
  totalExtraPaid: number
  totalPenalties: number
  totalPaid: number
} {
  return schedule.reduce(
    (acc, row) => {
      acc.totalInterest = roundMoney(acc.totalInterest + row.interest)
      acc.totalOrdinaryPaid = roundMoney(acc.totalOrdinaryPaid + row.ordinaryPayment)
      acc.totalExtraPaid = roundMoney(acc.totalExtraPaid + row.extraPayment)
      acc.totalPenalties = roundMoney(acc.totalPenalties + row.penalty)
      acc.totalPaid = roundMoney(
        acc.totalPaid + row.ordinaryPayment + row.extraPayment + row.penalty,
      )
      return acc
    },
    {
      totalInterest: 0,
      totalOrdinaryPaid: 0,
      totalExtraPaid: 0,
      totalPenalties: 0,
      totalPaid: 0,
    },
  )
}

export function groupScheduleByYear(schedule: AmortizationRow[]): AnnualAmortizationRow[] {
  const years = new Map<number, AnnualAmortizationRow>()

  for (const row of schedule) {
    const current = years.get(row.year)
    if (!current) {
      years.set(row.year, {
        year: row.year,
        initialBalance: row.initialBalance,
        interest: row.interest,
        ordinaryPayment: row.ordinaryPayment,
        principalPaid: row.principalPaid,
        extraPayment: row.extraPayment,
        penalty: row.penalty,
        finalBalance: row.finalBalance,
      })
      continue
    }

    current.interest = roundMoney(current.interest + row.interest)
    current.ordinaryPayment = roundMoney(current.ordinaryPayment + row.ordinaryPayment)
    current.principalPaid = roundMoney(current.principalPaid + row.principalPaid)
    current.extraPayment = roundMoney(current.extraPayment + row.extraPayment)
    current.penalty = roundMoney(current.penalty + row.penalty)
    current.finalBalance = row.finalBalance
  }

  return [...years.values()]
}

export function quoteMortgage(input: MortgageQuoteInput): MortgageQuote | null {
  const propertyPrice = clampNonNegative(input.propertyPrice)
  const termYears = input.termYears
  if (propertyPrice <= 0 || !Number.isFinite(termYears) || termYears <= 0) return null
  if (!Number.isFinite(input.annualRatePercent) || input.annualRatePercent < 0) return null

  const financing = resolveFinancedAmount(
    propertyPrice,
    input.financingMode,
    input.financingPercent,
    input.financingAmount,
  )
  if (financing.financedAmount <= 0) return null

  const termMonths = Math.round(termYears * 12)
  if (termMonths <= 0) return null

  const monthlyPrincipalAndInterest = monthlyPayment(
    financing.financedAmount,
    input.annualRatePercent,
    termMonths,
  )
  const monthlyInsuranceAndCosts = roundMoney(
    clampNonNegative(input.lifeInsuranceMonthly ?? 0) +
      clampNonNegative(input.propertyInsuranceMonthly ?? 0) +
      clampNonNegative(input.additionalMonthlyCosts ?? 0),
  )
  const schedule = buildStandardSchedule(
    financing.financedAmount,
    input.annualRatePercent,
    termMonths,
  )
  const totals = summarizeSchedule(schedule)
  const totalInsuranceAndCosts = roundMoney(monthlyInsuranceAndCosts * schedule.length)

  return {
    propertyPrice,
    financedAmount: financing.financedAmount,
    downPayment: financing.downPayment,
    financingPercent: financing.financingPercent,
    annualRatePercent: input.annualRatePercent,
    termMonths,
    monthlyPrincipalAndInterest,
    monthlyInsuranceAndCosts,
    monthlyPayment: roundMoney(monthlyPrincipalAndInterest + monthlyInsuranceAndCosts),
    totalInterest: totals.totalInterest,
    totalPaidToBank: totals.totalOrdinaryPaid,
    totalInsuranceAndCosts,
    schedule,
  }
}
