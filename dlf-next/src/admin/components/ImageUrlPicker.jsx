import React, { useState, useEffect } from 'react'
import { Image as ImageIcon, Link as LinkIcon, Check, AlertCircle, RefreshCw } from 'lucide-react'
import ImageLibraryModal from './ImageLibraryModal'

export default function ImageUrlPicker({
  label,
  value,
  onChange,
  description = '',
  className = '',
  scope = 'all',
}) {
  const [isValid, setIsValid] = useState(true)
  const [retryKey, setRetryKey] = useState(0)
  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    if (!value) {
      setIsValid(true)
      return
    }
    const isPath = value.startsWith('/')
    const isUrl = value.startsWith('http://') || value.startsWith('https://')
    setIsValid(isPath || isUrl)
  }, [value])

  const handleUrlChange = (val) => {
    onChange(val)
    if (!val) {
      setIsValid(true)
      return
    }
    const isPath = val.startsWith('/')
    const isUrl = val.startsWith('http://') || val.startsWith('https://')
    setIsValid(isPath || isUrl)
  }

  const handleSelectFromLibrary = (url) => {
    handleUrlChange(url)
  }

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-xs font-semibold text-brand-charcoal flex items-center gap-1.5">
          <ImageIcon className="h-3.5 w-3.5 text-brand-greenDeep" />
          {label}
        </label>
      )}
      {description && (
        <span className="text-xs text-brand-muted">{description}</span>
      )}

      <div className="relative rounded-xl border border-gray-200 bg-white overflow-hidden">
        <div className="relative flex items-center border-b border-gray-100">
          <span className="absolute left-3 text-brand-muted">
            <LinkIcon className="h-4 w-4" />
          </span>
          <input
            type="text"
            value={value || ''}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="e.g. /media/images/cover.webp or https://..."
            className="w-full bg-transparent text-brand-charcoal pl-9 pr-28 py-2.5 text-xs focus:outline-none placeholder:text-brand-muted/70"
          />
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="absolute right-2 px-3 py-1.5 rounded-lg bg-brand-greenDeep/8 hover:bg-brand-greenDeep text-brand-greenDeep hover:text-white text-xs font-semibold cursor-pointer border border-brand-greenDeep/15 transition-colors flex items-center gap-1"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Library
          </button>
        </div>

        <div className="p-4 min-h-[140px] bg-brand-bg/60 flex flex-col items-center justify-center relative">
          {value ? (
            isValid ? (
              <div className="relative group max-w-full flex flex-col items-center gap-2">
                <img
                  key={retryKey}
                  src={value}
                  alt="Preview"
                  className="max-h-[160px] max-w-full object-contain rounded-lg border border-gray-200 bg-white"
                  onError={() => setIsValid(false)}
                />
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 bg-brand-greenDeep/10 text-brand-greenDeep px-2.5 py-0.5 rounded-full text-xs font-semibold">
                    <Check className="h-3 w-3" /> Loaded
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="px-3 py-1 bg-white hover:bg-brand-greenDeep hover:text-white border border-gray-200 text-brand-charcoal text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    Change Image
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 flex flex-col items-center justify-center text-red-600 gap-1.5">
                <AlertCircle className="h-6 w-6" />
                <span className="text-xs font-semibold">Unable to load image preview</span>
                <span className="text-xs text-brand-muted max-w-[260px]">
                  Ensure the path starts with / or http/https
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRetryKey((k) => k + 1)
                    setIsValid(true)
                  }}
                  className="mt-1 inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:border-brand-greenDeep/40 hover:text-brand-greenDeep cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Retry Preview
                </button>
              </div>
            )
          ) : (
            <div className="text-center py-4 flex flex-col items-center justify-center text-brand-muted gap-2">
              <ImageIcon className="h-8 w-8 text-gray-300" />
              <div>
                <p className="text-xs font-semibold text-brand-charcoal">No image selected</p>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="text-xs text-brand-greenDeep hover:underline mt-1 font-semibold cursor-pointer"
                >
                  Choose from Media Library
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ImageLibraryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSelect={handleSelectFromLibrary}
        scope={scope}
      />
    </div>
  )
}
