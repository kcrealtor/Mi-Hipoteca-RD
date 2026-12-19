import {
  monthlyPayment,
  summarizeSchedule,
  type AmortizationRow,
} from './mortgage'
import {
  addMonths,
  clampNonNegative,
  formatMonthYear,
  monthlyRateFromAnnualPercent,
  roundMoney,
} from './money'

export type ExtraPaymentFrequency =
  | 'unico'
  | 'mensual'
  | 'trimestral'
  | 'semestral'
  | 'anual'

export type ExtraPaymentMode = 'A' | 'B'

export type ExtraPaymentPlan = {
  amount: number
  frequency: ExtraPaymentFrequency
  startMonth: number
  endMonth?: number
}

export type PenaltyRule = {
  type: 'fixed' | 'percent'
  value: number
}

export type RateChangeScenario = {
  fromMonth: number
  newAnnualRatePercent: number
}

export type PaymentValidation = {
  expectedPayment: number
  firstMonthInterest: number
  coversInterest: boolean
  consistent: boolean
  warnings: string[]
}

export type LoanSimulationInput = {
  balance: number
  annualRatePercent: number
  remainingMonths: number
  scheduledPayment?: number
  extras?: ExtraPaymentPlan[]
  mode?: ExtraPaymentMode
  penalty?: PenaltyRule
  rateChange?: RateChangeScenario
  startDate?: Date
}

export type LoanSimulation = {
  schedule: AmortizationRow[]
  totalInterest: number
  totalOrdinaryPaid: number
  totalExtraPaid: number
  totalPenalties: number
  totalPaid: number
  monthsUsed: number
  finalBalance: number
  paidOff: boolean
  payoffLabel: string
  endingPayment: number
  startingPayment: number
  regularPayment: number
}

export type ExtraPaymentComparison = {
  baseline: LoanSimulation
  withExtras: LoanSimulation
  grossInterestSavings: number
  totalPenalties: number
  netInterestSavings: number
  monthsSaved: number
  newMonthlyPayment: number | null
  validation: PaymentValidation | null
}

const FREQUENCY_STEP: Record<Exclude<ExtraPaymentFrequency, 'unico'>, number> = {
  mensual: 1,
  trimestral: 3,
  semestral: 6,
  anual: 12,
}

export function extraAmountForMonth(plans: ExtraPaymentPlan[], month: number): number {
  let total = 0
  for (const plan of plans) {
    const amount = clampNonNegative(plan.amount)
    if (amount <= 0) continue
    const start = Math.max(1, Math.floor(plan.startMonth))
    const end = plan.endMonth !== undefined ? Math.floor(plan.endMonth) : Number.POSITIVE_INFINITY
    if (month < start || month > end) continue

    if (plan.frequency === 'unico') {
      if (month === start) total += amount
      continue
    }

    const step = FREQUENCY_STEP[plan.frequency]
    if ((month - start) % step === 0) total += amount
  }
  return roundMoney(total)
}

export function penaltyForExtra(extraAmount: number, penalty?: PenaltyRule): number {
  if (!penalty || extraAmount <= 0) return 0
  const value = clampNonNegative(penalty.value)
  if (value <= 0) return 0
  if (penalty.type === 'percent') return roundMoney((extraAmount * value) / 100)
  return roundMoney(value)
}

export function validateScheduledPayment(input: {
  balance: number
  annualRatePercent: number
  remainingMonths: number
  payment: number
}): PaymentValidation {
  const expectedPayment = monthlyPayment(
    input.balance,
    input.annualRatePercent,
    input.remainingMonths,
  )
  const firstMonthInterest = roundMoney(
    clampNonNegative(input.balance) * monthlyRateFromAnnualPercent(input.annualRatePercent),
  )
  const payment = clampNonNegative(input.payment)
  const coversInterest = payment > firstMonthInterest + 0.009 || input.annualRatePercent === 0
  const tolerance = Math.max(1, expectedPayment * 0.02)
  const consistent = Math.abs(payment - expectedPayment) <= tolerance
  const warnings: string[] = []

  if (!coversInterest) {
    warnings.push(
      'La cuota indicada no cubre los intereses del primer mes. Con ese pago el saldo no bajaría y la simulación no puede amortizar el préstamo con normalidad.',
    )
  } else if (!consistent) {
    warnings.push(
      `La cuota indicada no coincide con la cuota estimada para este saldo, tasa y plazo (${expectedPayment.toFixed(2)}). Revisa si el banco te cobra seguros dentro de esa cifra o si el plazo restante es distinto.`,
    )
  }

  return {
    expectedPayment,
    firstMonthInterest,
    coversInterest,
    consistent,
    warnings,
  }
}

function rateForMonth(
  month: number,
  annualRatePercent: number,
  rateChange?: RateChangeScenario,
): number {
  if (
    rateChange &&
    month >= Math.max(1, Math.floor(rateChange.fromMonth)) &&
    Number.isFinite(rateChange.newAnnualRatePercent) &&
    rateChange.newAnnualRatePercent >= 0
  ) {
    return rateChange.newAnnualRatePercent
  }
  return annualRatePercent
}

export function simulateLoan(input: LoanSimulationInput): LoanSimulation {
  const remainingMonths = Math.max(0, Math.floor(input.remainingMonths))
  const extras = input.extras ?? []
  const mode = input.mode ?? 'A'
  const startDate = input.startDate ?? new Date()
  const schedule: AmortizationRow[] = []

  let balance = roundMoney(clampNonNegative(input.balance))
  let currentRate = input.annualRatePercent
  let payment =
    input.scheduledPayment && input.scheduledPayment > 0
      ? roundMoney(input.scheduledPayment)
      : monthlyPayment(balance, currentRate, remainingMonths)
  const startingPayment = payment
  let regularPayment = payment

  const safetyCap = Math.max(remainingMonths * 2, remainingMonths + 24, 1)

  for (let month = 1; month <= safetyCap && balance > 0.009; month += 1) {
    const nextRate = rateForMonth(month, input.annualRatePercent, input.rateChange)
    const rateChanged = nextRate !== currentRate
    currentRate = nextRate

    const monthsLeftInOriginalTerm = remainingMonths - month + 1
    if (rateChanged && monthsLeftInOriginalTerm > 0) {
      payment = monthlyPayment(balance, currentRate, monthsLeftInOriginalTerm)
      regularPayment = payment
    }

    if (mode === 'B' && month > remainingMonths) break
    if (mode === 'A' && month > remainingMonths && extras.length === 0) break

    const initialBalance = balance
    const monthlyRate = monthlyRateFromAnnualPercent(currentRate)
    const interest = roundMoney(initialBalance * monthlyRate)
    const amountDue = roundMoney(initialBalance + interest)

    if (payment <= interest && currentRate > 0 && amountDue > payment) {
      schedule.push({
        period: month,
        year: Math.ceil(month / 12),
        monthInYear: ((month - 1) % 12) + 1,
        initialBalance,
        interest,
        ordinaryPayment: roundMoney(Math.min(payment, amountDue)),
        principalPaid: 0,
        extraPayment: 0,
        penalty: 0,
        finalBalance: initialBalance,
        annualRatePercent: currentRate,
      })
      break
    }

    const forcePayoff =
      payment >= amountDue ||
      (mode === 'B' && month === remainingMonths) ||
      (mode === 'A' && extras.length === 0 && month === remainingMonths)

    const ordinaryPayment = forcePayoff ? amountDue : Math.min(payment, amountDue)
    const principalPaid = roundMoney(Math.min(initialBalance, Math.max(0, ordinaryPayment - interest)))
    balance = roundMoney(Math.max(0, initialBalance - principalPaid))

    let extraPayment = 0
    let penalty = 0
    if (balance > 0) {
      extraPayment = roundMoney(Math.min(balance, extraAmountForMonth(extras, month)))
      if (extraPayment > 0) {
        penalty = penaltyForExtra(extraPayment, input.penalty)
        balance = roundMoney(Math.max(0, balance - extraPayment))
      }
    }

    schedule.push({
      period: month,
      year: Math.ceil(month / 12),
      monthInYear: ((month - 1) % 12) + 1,
      initialBalance,
      interest,
      ordinaryPayment: roundMoney(ordinaryPayment),
      principalPaid,
      extraPayment,
      penalty,
      finalBalance: balance,
      annualRatePercent: currentRate,
    })

    if (balance <= 0.009) {
      balance = 0
      break
    }

    const remainingAfterThisMonth = remainingMonths - month
    if (mode === 'B' && extraPayment > 0 && remainingAfterThisMonth > 0) {
      payment = monthlyPayment(balance, currentRate, remainingAfterThisMonth)
      regularPayment = payment
    }

    if (mode === 'B' && month >= remainingMonths) {
      break
    }
  }

  const totals = summarizeSchedule(schedule)
  const monthsUsed = schedule.length
  const last = schedule.at(-1)
  const paidOff = (last?.finalBalance ?? balance) <= 0.009
  const payoffDate = addMonths(startDate, Math.max(0, monthsUsed - 1))

  return {
    schedule,
    totalInterest: totals.totalInterest,
    totalOrdinaryPaid: totals.totalOrdinaryPaid,
    totalExtraPaid: totals.totalExtraPaid,
    totalPenalties: totals.totalPenalties,
    totalPaid: totals.totalPaid,
    monthsUsed,
    finalBalance: last?.finalBalance ?? balance,
    paidOff,
    payoffLabel: formatMonthYear(payoffDate),
    endingPayment: last?.ordinaryPayment ?? startingPayment,
    startingPayment,
    regularPayment,
  }
}

export function compareExtraPayments(input: LoanSimulationInput): ExtraPaymentComparison {
  const validation =
    input.scheduledPayment && input.scheduledPayment > 0
      ? validateScheduledPayment({
          balance: input.balance,
          annualRatePercent: input.annualRatePercent,
          remainingMonths: input.remainingMonths,
          payment: input.scheduledPayment,
        })
      : null

  const baseline = simulateLoan({
    ...input,
    extras: [],
    mode: 'A',
    penalty: undefined,
  })
  const withExtras = simulateLoan({
    ...input,
    extras: input.extras ?? [],
    mode: input.mode ?? 'A',
  })

  const grossInterestSavings = roundMoney(baseline.totalInterest - withExtras.totalInterest)
  const totalPenalties = withExtras.totalPenalties
  const netInterestSavings = roundMoney(grossInterestSavings - totalPenalties)
  const monthsSaved = Math.max(0, baseline.monthsUsed - withExtras.monthsUsed)

  return {
    baseline,
    withExtras,
    grossInterestSavings,
    totalPenalties,
    netInterestSavings,
    monthsSaved,
    newMonthlyPayment: (input.mode ?? 'A') === 'B' ? withExtras.regularPayment : null,
    validation,
  }
}
