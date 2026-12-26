'use client'

import React, { useEffect, useRef, useCallback } from 'react'
import { X } from 'lucide-react'
import { useFeedback } from '../context/FeedbackContext'

const SIZE_CLASSES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
  '2xl': 'max-w-5xl',
  reel: 'max-w-sm sm:max-w-md',
}

// Module-level stack so Esc closes ONLY the topmost open modal
const modalStack = []
let nextModalId = 1

export function isAnyAdminModalOpen() {
  return modalStack.length > 0
}

export default function AdminModal({
  isOpen,
  onClose,
  title,
  subtitle = '',
  size = 'lg',
  isDirty = false,
  confirmDiscardTitle = 'Discard Unsaved Changes?',
  confirmDiscardMessage = 'You have unsaved edits in this dialog. Close and discard them?',
  footer = null,
  bodyClassName = 'flex-1 overflow-y-auto px-6 py-5 space-y-4',
  panelClassName = '',
  backdropClassName = 'bg-brand-charcoal/55 backdrop-blur-xs',
  hideHeader = false,
  children,
}) {
  const feedback = useFeedback()
  const confirmFn = feedback?.confirm
  const modalIdRef = useRef(null)
  const panelRef = useRef(null)
  const prevFocusRef = useRef(null)

  const handleRequestClose = useCallback(async () => {
    if (isDirty && confirmFn) {
      const ok = await confirmFn({
        title: confirmDiscardTitle,
        message: confirmDiscardMessage,
        confirmLabel: 'Discard Changes',
        cancelLabel: 'Keep Editing',
        tone: 'danger',
      })
      if (!ok) return
    }
    onClose?.()
  }, [isDirty, confirmFn, confirmDiscardTitle, confirmDiscardMessage, onClose])

  // Keep latest close handler ref for global keydown
  const closeHandlerRef = useRef(handleRequestClose)
  useEffect(() => {
    closeHandlerRef.current = handleRequestClose
  }, [handleRequestClose])

  useEffect(() => {
    if (!isOpen) return
    const id = nextModalId++
    modalIdRef.current = id
    modalStack.push(id)

    prevFocusRef.current = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusTimer = requestAnimationFrame(() => {
      const root = panelRef.current
      if (!root) return
      const target = root.querySelector(
        'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex="0"]'
      )
      if (target && typeof target.focus === 'function') {
        target.focus()
      }
    })

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (modalStack[modalStack.length - 1] !== id) return
        e.preventDefault()
        e.stopPropagation()
        closeHandlerRef.current?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown, true)

    return () => {
      cancelAnimationFrame(focusTimer)
      window.removeEventListener('keydown', handleKeyDown, true)
      const idx = modalStack.lastIndexOf(id)
      if (idx !== -1) modalStack.splice(idx, 1)
      if (modalStack.length === 0) {
        document.body.style.overflow = prevOverflow
      }
      if (prevFocusRef.current && typeof prevFocusRef.current.focus === 'function') {
        try {
          prevFocusRef.current.focus()
        } catch {
          // ignore
        }
      }
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 ${backdropClassName}`}
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleRequestClose()
      }}
    >
      <div
        ref={panelRef}
        className={
          panelClassName ||
          `w-full ${SIZE_CLASSES[size] || SIZE_CLASSES.lg} max-h-[90dvh] bg-white border border-brand-greenDeep/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden`
        }
      >
        {!hideHeader && (
          <div className="px-6 py-4 border-b border-gray-200 bg-brand-bg/50 flex items-start justify-between gap-4 shrink-0">
            <div className="min-w-0">
              <h3 className="text-base font-bold text-brand-greenDeep truncate">{title}</h3>
              {subtitle && (
                <p className="text-xs text-brand-muted mt-0.5 leading-relaxed">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Close modal"
              className="p-1.5 rounded-lg text-brand-muted hover:text-brand-charcoal hover:bg-white border border-transparent hover:border-gray-200 transition-colors cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className={bodyClassName}>{children}</div>

        {footer && (
          <div className="px-6 py-3.5 border-t border-gray-200 bg-brand-bg/40 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
