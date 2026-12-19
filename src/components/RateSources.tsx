import {
  RATE_METHODOLOGY,
  RATE_VERIFICATION_DATE,
  RATE_WARNING,
  bankRates,
  entitiesWithoutPublicRate,
} from '../data/bankRates'
import { formatPercent } from '../lib/format'
import { Collapsible } from './Common'
import { RateDetails } from './RatePicker'

export function RateSources() {
  return (
    <Collapsible title="Fuentes de tasas verificadas">
      <p className="help">
        Verificadas el {RATE_VERIFICATION_DATE}. {RATE_METHODOLOGY}
      </p>
      <p className="note">{RATE_WARNING}</p>
      <div className="stack">
        {bankRates.map((rate) => (
          <RateDetails key={`${rate.entidad}-${rate.monedaFuente}-${rate.tasa}`} rate={rate} />
        ))}
        {entitiesWithoutPublicRate.map((entity) => (
          <div className="rate-details" key={entity.entidad}>
            <strong>{entity.entidad}</strong>
            <p>{entity.estado}</p>
            <p>{entity.motivo}</p>
            <p>
              URL oficial revisada:{' '}
              <a href={entity.enlacesRevisados[0]} target="_blank" rel="noreferrer">
                {entity.enlacesRevisados[0]}
              </a>
            </p>
            <ul className="source-list">
              {entity.enlacesRevisados.map((url) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer">
                    {url}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="help">
        Resumen rápido:{' '}
        {bankRates.map((rate) => `${rate.entidad} ${formatPercent(rate.tasa)}`).join(' · ')}
      </p>
    </Collapsible>
  )
}
