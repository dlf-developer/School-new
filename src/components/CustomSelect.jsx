import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'

/**
 * Accessible dark-slate custom dropdown replacing native <select>.
 */
export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select option',
  label = '',
  className = '',
  disabled = false,
}) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const containerRef = useRef(null)

  const selectedOption = options.find((opt) => opt.value === value)

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  useEffect(() => {
    if (open) {
      const idx = options.findIndex((opt) => opt.value === value)
      setActiveIndex(idx >= 0 ? idx : 0)
    }
  }, [open, options, value])

  const selectByIndex = (idx) => {
    const item = options[idx]
    if (!item) return
    onChange(item.value)
    setOpen(false)
  }

  const handleKeyDown = (event) => {
    if (disabled) return
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
      } else if (activeIndex >= 0) {
        selectByIndex(activeIndex)
      }
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
      } else {
        setActiveIndex((prev) => (prev + 1) % Math.max(options.length, 1))
      }
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setOpen(true)
      } else {
        setActiveIndex((prev) => (prev - 1 + options.length) % Math.max(options.length, 1))
      }
    }
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
          {label}
        </span>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900/90 border text-sm text-left transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
          open
            ? 'border-indigo-500/70 text-white'
            : 'border-slate-700/70 text-slate-200 hover:border-slate-600'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <span className="truncate font-medium">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-indigo-400' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute z-50 mt-1.5 w-full min-w-[180px] rounded-xl bg-slate-900 border border-slate-700/80 shadow-2xl shadow-black/60 py-1.5 max-h-64 overflow-y-auto"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value
            const isFocused = idx === activeIndex
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => selectByIndex(idx)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-medium text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-500/15 text-indigo-300'
                    : isFocused
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-300 hover:bg-slate-800/70'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="h-3.5 w-3.5 text-indigo-400 shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
