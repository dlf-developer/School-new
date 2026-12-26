import React, { useEffect, useRef } from 'react'
import { Save, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react'

function formatTime(date) {
  if (
    !(date instanceof Date) ||
    Number.isNaN(date.getTime())
  )
    return "";
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function SaveBar({
  onSave,
  onReset,
  isDirty = true,
  isSaving = false,
  error = "",
  lastSavedAt = null,
}) {
  const savedLabel = formatTime(lastSavedAt);
  const saveRef = useRef({ onSave, isSaving, isDirty, error })

  useEffect(() => {
    saveRef.current = { onSave, isSaving, isDirty, error }
  }, [onSave, isSaving, isDirty, error])

  // Global Cmd/Ctrl + S shortcut dispatched by AdminApp
  useEffect(() => {
    const handleShortcutSave = () => {
      const cur = saveRef.current
      if (cur.onSave && !cur.isSaving && (cur.isDirty || cur.error)) {
        cur.onSave()
      }
    }
    window.addEventListener('dlf-admin-save', handleShortcutSave)
    return () => window.removeEventListener('dlf-admin-save', handleShortcutSave)
  }, [])

  return (
    <div className="fixed bottom-0 right-0 left-0 lg:left-64 bg-white/95 backdrop-blur-md border-t border-brand-greenDeep/12 py-3.5 px-4 sm:px-8 z-30 shadow-[0_-8px_24px_rgba(43,81,38,0.06)]">
      {error && (
        <div className="mb-2.5 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs sm:text-sm font-medium">
          {isDirty ? (
            <span className="flex items-center gap-2 text-brand-greenDeep">
              <span className="h-2 w-2 rounded-full bg-brand-gold" />
              Unsaved changes ready to save
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-brand-muted">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              {savedLabel
                ? `Saved at ${savedLabel}`
                : "All changes are saved"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onReset}
            disabled={isSaving}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 bg-white text-red-700 hover:bg-red-50 transition-colors text-xs sm:text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            type="button"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Defaults
          </button>

          <button
            onClick={onSave}
            disabled={isSaving || (!isDirty && !error)}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white font-semibold transition-colors shadow-sm disabled:opacity-55 disabled:cursor-not-allowed text-xs sm:text-sm cursor-pointer"
            type="button"
          >
            <Save className="h-4 w-4 text-brand-goldlight" />
            {isSaving
              ? "Saving..."
              : error
                ? "Retry Save"
                : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
