import { maxPrincipalFromPayment, monthlyPayment } from './mortgage'
import { clampNonNegative, roundMoney } from './money'

export type Nationality = 'dominicano' | 'extranjero'
export type GoverningLimit = 'ingresos' | 'inicial' | 'ninguno'

export type CapacityAssumptions = {
  financingPercent: number
  downPaymentPercent: number
  debtRatioPercent: number
  recurringCharges: number
}

export type CapacityInput = {
  nationality: Nationality
  monthlyIncome: number
  additionalIncome?: number
  coApplicantIncome?: number
  otherDebts: number
  annualRatePercent: number
  termYears: number
  savingsForDownPayment?: number
  assumptions?: Partial<CapacityAssumptions>
}

export type CapacityResult = {
  nationality: Nationality
  totalIncome: number
  debtRatioPercent: number
  financingPercent: number
  downPaymentPercent: number
  availableMonthlyPayment: number
  paymentClamped: boolean
  maxFinancingByIncome: number
  accessiblePriceByIncome: number
  downPaymentByIncome: number
  savingsLimitedPrice: number | null
  savingsLimitedFinancing: number | null
  governingLimit: GoverningLimit
  estimatedFinancing: number
  accessiblePrice: number
  downPaymentNeeded: number
  estimatedMonthlyPayment: number
  explanation: string
}

export const DEFAULT_ASSUMPTIONS: Record<Nationality, CapacityAssumptions> = {
  dominicano: {
    financingPercent: 80,
    downPaymentPercent: 20,
    debtRatioPercent: 40,
    recurringCharges: 0,
  },
  extranjero: {
    financingPercent: 70,
    downPaymentPercent: 30,
    debtRatioPercent: 40,
    recurringCharges: 0,
  },
}

export function assumptionsFor(
  nationality: Nationality,
  overrides?: Partial<CapacityAssumptions>,
): CapacityAssumptions {
  const defaults = DEFAULT_ASSUMPTIONS[nationality]
  const financingPercent = clampPercent(
    overrides?.financingPercent ?? defaults.financingPercent,
  )
  const downPaymentPercent = clampPercent(
    overrides?.downPaymentPercent ?? 100 - financingPercent,
  )
  return {
    financingPercent,
    downPaymentPercent:
      overrides?.downPaymentPercent !== undefined
        ? downPaymentPercent
        : roundMoney(100 - financingPercent),
    debtRatioPercent: clampPercent(overrides?.debtRatioPercent ?? defaults.debtRatioPercent),
    recurringCharges: clampNonNegative(overrides?.recurringCharges ?? 0),
  }
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, value))
}

export function calculateCapacity(input: CapacityInput): CapacityResult | null {
  const monthlyIncome = clampNonNegative(input.monthlyIncome)
  const additionalIncome = clampNonNegative(input.additionalIncome ?? 0)
  const coApplicantIncome = clampNonNegative(input.coApplicantIncome ?? 0)
  const otherDebts = clampNonNegative(input.otherDebts)
  const termYears = input.termYears
  const annualRatePercent = input.annualRatePercent

  if (monthlyIncome + additionalIncome + coApplicantIncome <= 0) return null
  if (!Number.isFinite(termYears) || termYears <= 0) return null
  if (!Number.isFinite(annualRatePercent) || annualRatePercent < 0) return null

  const assumptions = assumptionsFor(input.nationality, input.assumptions)
  const totalIncome = roundMoney(monthlyIncome + additionalIncome + coApplicantIncome)
  const rawAvailable = roundMoney(
    (totalIncome * assumptions.debtRatioPercent) / 100 -
      otherDebts -
      assumptions.recurringCharges,
  )
  const paymentClamped = rawAvailable <= 0
  const availableMonthlyPayment = paymentClamped ? 0 : rawAvailable
  const termMonths = Math.round(termYears * 12)

  const maxFinancingByIncome = maxPrincipalFromPayment(
    availableMonthlyPayment,
    annualRatePercent,
    termMonths,
  )
  const financingRatio = assumptions.financingPercent / 100
  const downRatio = assumptions.downPaymentPercent / 100

  const accessiblePriceByIncome =
    financingRatio > 0 ? roundMoney(maxFinancingByIncome / financingRatio) : 0
  const downPaymentByIncome = roundMoney(accessiblePriceByIncome - maxFinancingByIncome)

  const savings = input.savingsForDownPayment
  const hasSavings = savings !== undefined && Number.isFinite(savings) && savings >= 0
  const savingsLimitedPrice =
    hasSavings && downRatio > 0 ? roundMoney(clampNonNegative(savings) / downRatio) : null
  const savingsLimitedFinancing =
    savingsLimitedPrice !== null ? roundMoney(savingsLimitedPrice * financingRatio) : null

  let governingLimit: GoverningLimit = paymentClamped ? 'ninguno' : 'ingresos'
  let accessiblePrice = accessiblePriceByIncome
  let estimatedFinancing = maxFinancingByIncome
  let downPaymentNeeded = downPaymentByIncome

  if (
    savingsLimitedPrice !== null &&
    savingsLimitedFinancing !== null &&
    (paymentClamped || savingsLimitedPrice < accessiblePriceByIncome)
  ) {
    governingLimit = 'inicial'
    accessiblePrice = savingsLimitedPrice
    estimatedFinancing = savingsLimitedFinancing
    downPaymentNeeded = roundMoney(accessiblePrice - estimatedFinancing)
  }

  const estimatedMonthlyPayment =
    estimatedFinancing > 0
      ? monthlyPayment(estimatedFinancing, annualRatePercent, termMonths)
      : 0

  let explanation =
    'La cuota disponible se calcula con un porcentaje orientativo de tus ingresos, menos otras deudas y cargos recurrentes.'
  if (paymentClamped) {
    explanation =
      'Tus deudas y cargos recurrentes igualan o superan el porcentaje orientativo de tus ingresos. Con estos datos, la cuota disponible es 0 y no hay capacidad estimada por ingresos.'
  } else if (governingLimit === 'inicial') {
    explanation =
      'El límite que gobierna es la inicial disponible: tus ahorros alcanzan para un precio menor que el permitido por tus ingresos.'
  } else if (savingsLimitedPrice !== null) {
    explanation =
      'El límite que gobierna son tus ingresos: la inicial disponible alcanzaría para un precio igual o mayor.'
  }

  return {
    nationality: input.nationality,
    totalIncome,
    debtRatioPercent: assumptions.debtRatioPercent,
    financingPercent: assumptions.financingPercent,
    downPaymentPercent: assumptions.downPaymentPercent,
    availableMonthlyPayment,
    paymentClamped,
    maxFinancingByIncome,
    accessiblePriceByIncome,
    downPaymentByIncome,
    savingsLimitedPrice,
    savingsLimitedFinancing,
    governingLimit,
    estimatedFinancing,
    accessiblePrice,
    downPaymentNeeded,
    estimatedMonthlyPayment,
    explanation,
  }
}
