'use client'

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react'
import { CheckCircle2, AlertCircle, Info, X, AlertTriangle } from 'lucide-react'

const FeedbackContext = createContext(null)

const MAX_TOASTS = 4

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [confirmState, setConfirmState] = useState(null)
  const confirmResolverRef = useRef(null)
  const timersRef = useRef(new Map())

  const removeToast = useCallback((id) => {
    const timer = timersRef.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timersRef.current.delete(id)
    }
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const pushToast = useCallback(
    (type, message) => {
      const text = String(message || '').trim()
      if (!text) return
      const duration = type === 'error' ? 7000 : 4500

      setToasts((prev) => {
        const existing = prev.find((t) => t.type === type && t.message === text)
        if (existing) {
          const oldTimer = timersRef.current.get(existing.id)
          if (oldTimer) clearTimeout(oldTimer)
          const timer = setTimeout(() => removeToast(existing.id), duration)
          timersRef.current.set(existing.id, timer)
          return prev
        }

        const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        const timer = setTimeout(() => removeToast(id), duration)
        timersRef.current.set(id, timer)

        const next = [...prev, { id, type, message: text }]
        if (next.length > MAX_TOASTS) {
          const evicted = next.shift()
          const evictedTimer = timersRef.current.get(evicted.id)
          if (evictedTimer) {
            clearTimeout(evictedTimer)
            timersRef.current.delete(evicted.id)
          }
        }
        return next
      })
    },
    [removeToast]
  )

  const toast = useRef({
    success: (msg) => pushToast('success', msg),
    error: (msg) => pushToast('error', msg),
    info: (msg) => pushToast('info', msg),
  })
  useEffect(() => {
    toast.current = {
      success: (msg) => pushToast('success', msg),
      error: (msg) => pushToast('error', msg),
      info: (msg) => pushToast('info', msg),
    }
  }, [pushToast])

  const resolveConfirm = useCallback((result) => {
    const resolver = confirmResolverRef.current
    confirmResolverRef.current = null
    setConfirmState(null)
    if (resolver) resolver(result)
  }, [])

  const confirm = useCallback((options) => {
    const opts =
      typeof options === 'string'
        ? { title: 'Confirm Action', message: options }
        : options || {}

    if (confirmResolverRef.current) {
      confirmResolverRef.current(false)
      confirmResolverRef.current = null
    }

    return new Promise((resolve) => {
      confirmResolverRef.current = resolve
      setConfirmState({
        title: opts.title || 'Confirm Action',
        message: opts.message || 'Are you sure you want to continue?',
        confirmLabel: opts.confirmLabel || 'Confirm',
        cancelLabel: opts.cancelLabel || 'Cancel',
        tone: opts.tone === 'danger' ? 'danger' : 'default',
      })
    })
  }, [])

  // Close confirm dialog safely on Escape
  useEffect(() => {
    if (!confirmState) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        resolveConfirm(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [confirmState, resolveConfirm])

  // Cleanup timers and pending confirm resolver on unmount
  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach((timer) => clearTimeout(timer))
      timers.clear()
      if (confirmResolverRef.current) {
        confirmResolverRef.current(false)
        confirmResolverRef.current = null
      }
    }
  }, [])

  const api = {
    toast: {
      success: (msg) => toast.current.success(msg),
      error: (msg) => toast.current.error(msg),
      info: (msg) => toast.current.info(msg),
    },
    confirm,
  }

  return (
    <FeedbackContext.Provider value={api}>
      {children}

      {/* Toast Queue */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-20 right-4 sm:right-6 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
        >
          {toasts.map((item) => {
            const isSuccess = item.type === 'success'
            const isError = item.type === 'error'
            return (
              <div
                key={item.id}
                role="status"
                className={`pointer-events-auto rounded-xl border shadow-lg px-4 py-3 flex items-start gap-2.5 text-xs font-medium bg-white ${
                  isSuccess
                    ? 'border-emerald-200 text-emerald-900'
                    : isError
                    ? 'border-red-200 text-red-900'
                    : 'border-brand-greenDeep/20 text-brand-charcoal'
                }`}
              >
                {isSuccess ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : isError ? (
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                ) : (
                  <Info className="h-4 w-4 text-brand-greenDeep shrink-0 mt-0.5" />
                )}
                <span className="flex-1 leading-relaxed">{item.message}</span>
                <button
                  type="button"
                  onClick={() => removeToast(item.id)}
                  aria-label="Dismiss notification"
                  className="text-brand-muted hover:text-brand-charcoal cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Custom Confirm Modal */}
      {confirmState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="dlf-confirm-title"
          aria-describedby="dlf-confirm-desc"
        >
          <div
            className="absolute inset-0 bg-brand-charcoal/50 backdrop-blur-xs"
            onClick={() => resolveConfirm(false)}
          />
          <div className="relative w-full max-w-md bg-white border border-brand-greenDeep/15 rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex items-start gap-3">
              <div
                className={`p-2.5 rounded-xl border shrink-0 ${
                  confirmState.tone === 'danger'
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-brand-greenDeep/8 border-brand-greenDeep/15 text-brand-greenDeep'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h3
                  id="dlf-confirm-title"
                  className="text-base font-bold text-brand-charcoal"
                >
                  {confirmState.title}
                </h3>
                <p
                  id="dlf-confirm-desc"
                  className="text-xs text-brand-muted leading-relaxed"
                >
                  {confirmState.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-gray-100">
              <button
                type="button"
                autoFocus
                onClick={() => resolveConfirm(false)}
                className="px-4 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:bg-brand-bg transition-colors cursor-pointer"
              >
                {confirmState.cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => resolveConfirm(true)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  confirmState.tone === 'danger'
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-brand-greenDeep hover:bg-[#22421e] text-white'
                }`}
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  )
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext)
  if (ctx) return ctx
  return {
    toast: {
      success: () => {},
      error: () => {},
      info: () => {},
    },
    confirm: async () => true,
  }
}
