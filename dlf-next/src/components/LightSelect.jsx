'use client'

import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'

export function LightSelectOption({ option, isSelected, onSelect }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={isSelected}
      onClick={() => onSelect(option.value)}
      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition-colors ${
        isSelected
          ? 'bg-brand-gold/15 text-brand-charcoal font-bold'
          : 'text-brand-charcoal hover:bg-gray-50'
      }`}
    >
      <span className="truncate">{option.label}</span>
      {isSelected && <Check className="h-3.5 w-3.5 text-brand-gold shrink-0" />}
    </button>
  )
}

export default function LightSelect({ value, onChange, options = [], placeholder = 'Select...' }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)
  const selectedOption = options.find((opt) => opt.value === value)

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-brand-gold bg-gray-50/50 text-brand-charcoal text-left cursor-pointer"
      >
        <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 z-40 max-h-52 overflow-y-auto rounded-xl bg-white border border-gray-200 shadow-xl py-1"
        >
          {options.map((opt) => (
            <LightSelectOption
              key={opt.value}
              option={opt}
              isSelected={opt.value === value}
              onSelect={(val) => {
                onChange(val)
                setIsOpen(false)
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
