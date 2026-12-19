import { useId, useState } from 'react'
import { formatInputNumber, parseLocaleNumber } from '../lib/format'
import type { CurrencyCode } from '../lib/money'
import { CURRENCY_SYMBOL } from '../lib/money'

type MoneyFieldProps = {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  currency: CurrencyCode
  hint?: string
  optional?: boolean
}

export function MoneyField({ label, value, onChange, currency, hint, optional }: MoneyFieldProps) {
  const id = useId()
  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState('')

  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional ? ' (opcional)' : ''}
      </label>
      <div className="input-wrap">
        <span>{CURRENCY_SYMBOL[currency]}</span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={focused ? draft : formatInputNumber(value)}
          onFocus={() => {
            setFocused(true)
            setDraft(value === null ? '' : String(value))
          }}
          onChange={(event) => {
            const next = event.target.value
            setDraft(next)
            onChange(parseLocaleNumber(next))
          }}
          onBlur={() => {
            setFocused(false)
            onChange(parseLocaleNumber(draft))
          }}
        />
      </div>
      {hint ? <small className="help">{hint}</small> : null}
    </div>
  )
}

type NumberFieldProps = {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  suffix?: string
  hint?: string
  optional?: boolean
  min?: number
  max?: number
}

export function NumberField({
  label,
  value,
  onChange,
  suffix,
  hint,
  optional,
  min,
  max,
}: NumberFieldProps) {
  const id = useId()
  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState('')

  const commit = (raw: string) => {
    const parsed = parseLocaleNumber(raw)
    if (parsed === null) {
      onChange(null)
      return
    }
    let next = parsed
    if (min !== undefined) next = Math.max(min, next)
    if (max !== undefined) next = Math.min(max, next)
    onChange(next)
  }

  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional ? ' (opcional)' : ''}
      </label>
      <div className="input-wrap">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={focused ? draft : value === null ? '' : String(value)}
          onFocus={() => {
            setFocused(true)
            setDraft(value === null ? '' : String(value))
          }}
          onChange={(event) => {
            setDraft(event.target.value)
            commit(event.target.value)
          }}
          onBlur={() => {
            setFocused(false)
            commit(draft)
          }}
        />
        {suffix ? <span>{suffix}</span> : null}
      </div>
      {hint ? <small className="help">{hint}</small> : null}
    </div>
  )
}

type SegmentedProps<T extends string> = {
  label: string
  value: T
  onChange: (value: T) => void
  options: Array<{ value: T; label: string }>
  columns?: 2 | 3
}

export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  columns = 2,
}: SegmentedProps<T>) {
  return (
    <div className="field">
      <div className="label">{label}</div>
      <div className={`segmented ${columns === 3 ? 'triple' : ''}`}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`chip ${value === option.value ? 'active' : ''}`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
