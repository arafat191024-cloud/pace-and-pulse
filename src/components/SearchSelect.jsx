import { useState } from 'react'
import { fieldClass, labelClass } from '../lib/format'

export default function SearchSelect({ label, placeholder, options, value, onChange, emptyLabel = 'No matches' }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const selected = options.find((option) => option.value === value)
  const needle = query.trim().toLowerCase()
  const filtered = options.filter((option) => `${option.label} ${option.hint || ''}`.toLowerCase().includes(needle))

  return (
    <div>
      <span className={labelClass}>{label}</span>
      <input
        className={fieldClass}
        role="combobox"
        aria-expanded={open}
        value={open ? query : selected?.label || ''}
        placeholder={placeholder || selected?.label || ''}
        onFocus={() => {
          setOpen(true)
          setQuery('')
        }}
        onChange={(event) => {
          setQuery(event.target.value)
          setOpen(true)
        }}
        onBlur={() => setTimeout(() => setOpen(false), 160)}
      />
      {open && (
        <ul className="mt-1 max-h-48 overflow-y-auto border border-line bg-white">
          {!filtered.length && <li className="px-3 py-2 text-sm text-neutral-500">{emptyLabel}</li>}
          {filtered.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                className={`w-full px-3 py-2 text-left text-sm hover:bg-studio ${option.value === value ? 'bg-studio' : ''}`}
                onMouseDown={(event) => {
                  event.preventDefault()
                  onChange(option.value)
                  setOpen(false)
                  setQuery('')
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
