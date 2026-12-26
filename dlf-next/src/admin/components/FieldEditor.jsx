import React from 'react'
import CustomSelect from './CustomSelect'

export default function FieldEditor({
  label,
  value,
  onChange,
  type = 'text',
  placeholder = '',
  options = [],
  rows = 4,
  className = '',
  description = '',
}) {
  const baseInputClass =
    'w-full bg-white text-brand-charcoal border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand-greenDeep focus:ring-2 focus:ring-brand-greenDeep/15 transition-colors placeholder:text-brand-muted/70'

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-xs font-semibold text-brand-charcoal">
          {label}
        </label>
      )}
      {description && (
        <span className="text-xs text-brand-muted">{description}</span>
      )}

      {type === 'textarea' ? (
        <textarea
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={rows}
          className={baseInputClass}
        />
      ) : type === 'select' ? (
        <CustomSelect
          value={value || ''}
          onChange={onChange}
          options={options}
          placeholder={placeholder || 'Select an option'}
        />
      ) : type === 'number' ? (
        <input
          type="number"
          value={value === undefined || value === null ? '' : value}
          onChange={(e) => {
            const val = e.target.value
            onChange(val === '' ? 0 : Number(val))
          }}
          placeholder={placeholder}
          className={baseInputClass}
        />
      ) : (
        <input
          type={type}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={baseInputClass}
        />
      )}
    </div>
  )
}
