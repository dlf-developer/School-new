'use client'

import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'

export function SelectOption({ option, isSelected, isHighlighted, onSelect }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={isSelected}
      onClick={() => onSelect(option.value)}
      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
        isSelected
          ? 'bg-brand-greenDeep/10 text-brand-greenDeep font-semibold'
          : isHighlighted
          ? 'bg-brand-bg text-brand-charcoal'
          : 'text-brand-charcoal hover:bg-brand-bg'
      }`}
    >
      <span className="truncate">{option.label}</span>
      {isSelected && <Check className="h-3.5 w-3.5 text-brand-greenDeep shrink-0" />}
    </button>
  )
}

export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  disabled = false,
  className = '',
  id,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const containerRef = useRef(null)

  const selectedOption = options.find((opt) => opt.value === value)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleToggle = () => {
    if (disabled) return
    setIsOpen((prev) => {
      const next = !prev
      if (next) {
        const idx = options.findIndex((o) => o.value === value)
        setHighlightedIndex(idx >= 0 ? idx : 0)
      }
      return next
    })
  }

  const handleSelect = (val) => {
    onChange?.(val)
    setIsOpen(false)
  }

  const handleKeyDown = (e) => {
    if (disabled) return
    if (e.key === 'Escape') {
      setIsOpen(false)
      return
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!isOpen) {
        handleToggle()
      } else if (highlightedIndex >= 0 && options[highlightedIndex]) {
        handleSelect(options[highlightedIndex].value)
      }
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!isOpen) {
        setIsOpen(true)
        setHighlightedIndex(0)
      } else if (options.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % options.length)
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (isOpen && options.length > 0) {
        setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length)
      }
    }
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={`w-full flex items-center justify-between gap-2 bg-white text-brand-charcoal border rounded-xl px-3.5 py-2.5 text-sm transition-colors text-left ${
          isOpen
            ? 'border-brand-greenDeep ring-2 ring-brand-greenDeep/15'
            : 'border-gray-200 hover:border-brand-greenDeep/40'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className={`truncate ${selectedOption ? 'text-brand-charcoal' : 'text-brand-muted'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-brand-muted shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-brand-greenDeep' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 z-50 max-h-60 overflow-y-auto rounded-xl bg-white border border-brand-greenDeep/15 shadow-lg shadow-brand-greenDeep/10 py-1"
        >
          {options.length === 0 ? (
            <div className="px-3.5 py-2.5 text-xs text-brand-muted">No options available</div>
          ) : (
            options.map((opt, idx) => (
              <SelectOption
                key={String(opt.value)}
                option={opt}
                isSelected={opt.value === value}
                isHighlighted={idx === highlightedIndex}
                onSelect={handleSelect}
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}
