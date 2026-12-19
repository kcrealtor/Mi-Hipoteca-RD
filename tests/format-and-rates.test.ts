import { describe, expect, it } from 'vitest'
import verifiedBankRates from '../src/data/verified-bank-rates.json'
import {
  RATE_VERIFICATION_DATE,
  bankRates,
  entitiesWithoutPublicRate,
  getVerifiedBankRates,
  isVerifiedBankRate,
  rateMatchesCurrency,
} from '../src/data/bankRates'
import { formatMoney, formatYearsMonths, parseLocaleNumber } from '../src/lib/format'
import { composeWhatsAppMessage, WHATSAPP_DEFAULT_TEXT } from '../src/lib/whatsapp'
import { monthIndexFromMonthValue } from '../src/lib/money'

describe('format helpers', () => {
  it('formats RD$ and US$ with thousand separators', () => {
    expect(formatMoney(1234567.8, 'DOP')).toBe('RD$ 1,234,567.80')
    expect(formatMoney(85000, 'USD')).toBe('US$ 85,000.00')
  })

  it('parses typed amounts with thousand separators', () => {
    expect(parseLocaleNumber('1,250,000.50')).toBe(1250000.5)
    expect(parseLocaleNumber('RD$ 2,000')).toBe(2000)
    expect(parseLocaleNumber('')).toBeNull()
  })

  it('formats remaining terms in years and months', () => {
    expect(formatYearsMonths(14)).toBe('1 año y 2 meses')
    expect(formatYearsMonths(24)).toBe('2 años')
  })
})

describe('bankRates module', () => {
  it('loads the 12 verified records without changing numbers, dates or URLs', () => {
    expect(RATE_VERIFICATION_DATE).toBe('2026-12-19')
    expect(bankRates).toHaveLength(12)
    expect(verifiedBankRates.tasasVerificadas).toHaveLength(12)

    bankRates.forEach((rate, index) => {
      const source = verifiedBankRates.tasasVerificadas[index]
      expect(rate.entidad).toBe(source.entidad)
      expect(rate.monedaFuente).toBe(source.moneda)
      expect(rate.tasa).toBe(source.tasa)
      expect(rate.tipoTasa).toBe(source.tipoTasa)
      expect(rate.periodoFijo).toBe(source.periodoFijo)
      expect(rate.fechaVigencia).toBe(source.fechaVigencia)
      expect(rate.fechaVerificacion).toBe(source.fechaVerificacion)
      expect(rate.enlaceOficial).toBe(source.enlaceOficial)
      expect(rate.textoFuente).toBe(source.textoFuente)
      expect(isVerifiedBankRate(rate)).toBe(true)
    })
  })

  it('keeps the exact verified rates in source order', () => {
    expect(bankRates.map((rate) => rate.tasa)).toEqual([
      12.5, 13.6, 12.15, 7.5, 12.5, 11.9, 11.95, 12.15, 9.25, 11.51, 11.45, 8.64,
    ])
  })

  it('filters rates by selected currency while keeping unspecified and system averages', () => {
    const dop = getVerifiedBankRates('DOP')
    const usd = getVerifiedBankRates('USD')

    expect(dop.some((rate) => rate.entidad === 'Banco Popular Dominicano' && rate.tasa === 12.5)).toBe(
      true,
    )
    expect(usd.some((rate) => rate.entidad === 'Banco Popular Dominicano')).toBe(false)
    expect(dop.some((rate) => rate.entidad.includes('Scotiabank') && rate.tasa === 12.15)).toBe(true)
    expect(usd.some((rate) => rate.entidad.includes('Scotiabank') && rate.tasa === 7.5)).toBe(true)
    expect(dop.some((rate) => rate.tasa === 7.5)).toBe(false)
    expect(usd.some((rate) => rate.entidad.includes('Banreservas'))).toBe(true)
    expect(dop.some((rate) => rate.entidad.includes('SIMBAD') && rate.tasa === 11.51)).toBe(true)
    expect(usd.some((rate) => rate.entidad.includes('SIMBAD') && rate.tasa === 11.51)).toBe(true)
    expect(rateMatchesCurrency(bankRates[9], 'USD')).toBe(true)
  })

  it('lists Banco BHD without inventing a numeric rate', () => {
    expect(entitiesWithoutPublicRate).toHaveLength(1)
    expect(entitiesWithoutPublicRate[0]?.entidad).toBe('Banco BHD')
    expect(entitiesWithoutPublicRate[0]?.estado).toBe(
      'Sin tasa numérica pública verificable — usar tasa personalizada',
    )
    expect(entitiesWithoutPublicRate[0]?.enlacesRevisados[0]).toBe(
      'https://bhd.com.do/homepage-personal/prestamos/prestamos-hipotecarios',
    )
    expect(bankRates.some((rate) => rate.entidad === 'Banco BHD')).toBe(false)
  })

  it('rejects incomplete or unverified entries', () => {
    expect(
      isVerifiedBankRate({
        entidad: 'Banco Ejemplo',
        moneda: 'DOP',
        monedaFuente: 'RD$',
        tasa: 12,
        tipoTasa: 'fija',
        periodoFijo: '1 año',
        fechaVigencia: '',
        fechaVerificacion: '',
        enlaceOficial: '',
        textoFuente: '',
        caveats: [],
      }),
    ).toBe(false)
  })

  it('surfaces the required source caveats', () => {
    const popular = bankRates.find((rate) => rate.entidad === 'Banco Popular Dominicano')
    const alnap = bankRates.find((rate) => rate.entidad.includes('La Nacional'))
    const sb = bankRates.find((rate) => rate.entidad.includes('SIMBAD'))
    const bcrd = bankRates.find((rate) => rate.entidad.includes('BCRD') && rate.tasa === 11.45)

    expect(popular?.caveats.join(' ')).toMatch(/infiere como RD\$/)
    expect(alnap?.caveats.join(' ')).toMatch(/Anexo I/)
    expect(sb?.caveats.join(' ')).toMatch(/promedio del sistema/)
    expect(bcrd?.caveats.join(' ')).toMatch(/promedio del sistema/)
  })
})

describe('WhatsApp privacy defaults', () => {
  it('does not attach a simulation summary unless the user opts in', () => {
    const summary = 'Cuota estimada: RD$ 25,000.00'
    expect(composeWhatsAppMessage('cuota', summary, false)).toBe(WHATSAPP_DEFAULT_TEXT.cuota)
    expect(composeWhatsAppMessage('cuota', summary, true)).toContain(summary)
    expect(composeWhatsAppMessage('home', summary, true)).toContain('asesoría personalizada')
  })
})

describe('month index helper', () => {
  it('maps the current month to period 1', () => {
    const from = new Date(2026, 11, 19)
    expect(monthIndexFromMonthValue('2026-12', from)).toBe(1)
    expect(monthIndexFromMonthValue('2027-01', from)).toBe(2)
  })
})
