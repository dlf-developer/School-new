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
      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm transition-colors ${
        isSelected
          ? 'bg-brand-gold/15 text-brand-gold font-semibold'
          : isHighlighted
          ? 'bg-gray-800/70 text-white'
          : 'text-gray-200 hover:bg-gray-800/50 hover:text-white'
      }`}
    >
      <span className="truncate">{option.label}</span>
      {isSelected && <Check className="h-3.5 w-3.5 text-brand-gold shrink-0" />}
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
        className={`w-full flex items-center justify-between gap-2 bg-[#12121a]/95 text-white border rounded-lg px-3.5 py-2.5 text-sm transition-all text-left ${
          isOpen
            ? 'border-brand-gold/60 ring-1 ring-brand-gold/40'
            : 'border-gray-800 hover:border-gray-700'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className={`truncate ${selectedOption ? 'text-white' : 'text-gray-500'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-gray-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-brand-gold' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 z-50 max-h-60 overflow-y-auto rounded-xl bg-[#0e0e16] border border-gray-800 shadow-[0_16px_40px_rgba(0,0,0,0.75)] py-1"
        >
          {options.length === 0 ? (
            <div className="px-3.5 py-2.5 text-xs text-gray-500">No options available</div>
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
