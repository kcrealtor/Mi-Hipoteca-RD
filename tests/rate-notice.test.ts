import { describe, expect, it } from 'vitest'
import { bankRates } from '../src/data/bankRates'
import {
  CUSTOM_RATE_NOTICE,
  buildVerifiedRateNotice,
  formatSpanishLongDate,
  vigenciaDiffersFromVerification,
} from '../src/lib/rateNotice'

describe('rate date notice formatting', () => {
  it('formats ISO verification dates in clear Spanish', () => {
    expect(formatSpanishLongDate('2026-12-19')).toBe('19 de diciembre de 2026')
    expect(formatSpanishLongDate('2026-01-01')).toBe('1 de enero de 2026')
  })

  it('builds the per-bank notice from that bank verification date', () => {
    const popular = bankRates.find((rate) => rate.entidad === 'Banco Popular Dominicano')
    expect(popular).toBeDefined()
    expect(buildVerifiedRateNotice(popular!)).toBe(
      'Este cálculo está realizado considerando las tasas actualizadas al 19 de diciembre de 2026. Vigencia informada por Banco Popular Dominicano: No especificada en la página (aparece bajo la etiqueta \'Temporada de Préstamos\').',
    )
  })

  it('notes fechaVigencia when it differs from fechaVerificacion', () => {
    for (const rate of bankRates) {
      expect(rate.fechaVerificacion).toBe('2026-12-19')
      expect(vigenciaDiffersFromVerification(rate)).toBe(true)
      expect(buildVerifiedRateNotice(rate)).toContain('19 de diciembre de 2026')
      expect(buildVerifiedRateNotice(rate)).toContain(rate.fechaVigencia)
    }
  })

  it('omits the vigencia clause when both dates are the same', () => {
    expect(
      buildVerifiedRateNotice({
        entidad: 'Banco Ejemplo',
        fechaVerificacion: '2026-12-19',
        fechaVigencia: '2026-12-19',
      }),
    ).toBe('Este cálculo está realizado considerando las tasas actualizadas al 19 de diciembre de 2026.')
  })

  it('uses a short custom-rate notice', () => {
    expect(CUSTOM_RATE_NOTICE).toBe(
      'Este cálculo está realizado considerando una tasa personalizada ingresada por el usuario.',
    )
  })
})
