import type { BankRate } from '../data/bankRates'
import { CUSTOM_RATE_NOTICE, buildVerifiedRateNotice } from '../lib/rateNotice'

export function RateDateNotice({
  selectedRate,
  usingCustomRate,
}: {
  selectedRate?: BankRate
  usingCustomRate: boolean
}) {
  if (selectedRate) {
    return <p className="note rate-date-notice">{buildVerifiedRateNotice(selectedRate)}</p>
  }

  if (usingCustomRate) {
    return <p className="note rate-date-notice">{CUSTOM_RATE_NOTICE}</p>
  }

  return null
}
