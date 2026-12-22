'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { X, ImageIcon, Search, Upload, CheckCircle2, AlertCircle } from 'lucide-react'
import CustomSelect from './CustomSelect'

export default function ImageLibraryModal({ isOpen, onClose, onSelect, scope = 'all' }) {
  const [assets, setAssets] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [scopeFilter, setScopeFilter] = useState(scope || 'all')
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const fileInputRef = useRef(null)

  const fetchAssets = useCallback(async () => {
    if (!isOpen) return
    try {
      setIsLoading(true)
      const params = new URLSearchParams({ type: 'image' })
      if (scopeFilter !== 'all') params.set('scope', scopeFilter)
      if (searchQuery.trim()) params.set('q', searchQuery.trim())
      const res = await fetch(`/api/media?${params.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      if (res.ok) {
        setAssets(json.assets || [])
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false)
    }
  }, [isOpen, scopeFilter, searchQuery])

  useEffect(() => {
    fetchAssets()
  }, [fetchAssets])

  const handleQuickUpload = async (e) => {
    const file = e.target?.files?.[0]
    if (!file) return
    try {
      setIsUploading(true)
      setUploadError('')
      const formData = new FormData()
      formData.append('file', file)
      formData.append('scope', scopeFilter)
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Upload failed')
      if (json.url) {
        onSelect(json.url)
        onClose()
      }
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-[#0a0a10] border border-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 border-b border-gray-800/80 bg-[#07070c]">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-gold/10 rounded-lg">
              <ImageIcon className="h-5 w-5 text-brand-gold" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">Select or Upload Image</h2>
              <p className="text-xs text-gray-400">Pick from MongoDB Media Library or upload directly</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleQuickUpload}
              className="hidden"
              accept="image/*"
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-gold text-black text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {isUploading ? 'Uploading...' : 'Quick Upload'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="p-4 border-b border-gray-800/60 bg-[#0a0a10] grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search uploaded images..."
              className="w-full bg-[#12121a] border border-gray-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-brand-gold/60"
            />
          </div>
          <CustomSelect
            value={scopeFilter}
            onChange={setScopeFilter}
            options={[
              { value: 'all', label: 'All Scopes' },
              { value: 'dlf-sahibabad', label: 'DLPS Sahibabad' },
              { value: 'dlf-greater-noida', label: 'DLWS Greater Noida' },
              { value: 'master', label: 'Master Group' },
            ]}
          />
        </div>

        {uploadError && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="text-center py-12 text-xs text-gray-500">Loading images...</div>
          ) : assets.length === 0 ? (
            <div className="text-center py-12">
              <ImageIcon className="h-12 w-12 text-gray-700 mx-auto mb-4" />
              <p className="text-base text-gray-300 font-medium">No images found</p>
              <p className="text-sm text-gray-500 mt-1">
                Use &ldquo;Quick Upload&rdquo; above to upload an image immediately.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {assets.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    onSelect(img.url)
                    onClose()
                  }}
                  className="group relative bg-[#07070c] rounded-xl border border-gray-800 overflow-hidden hover:border-brand-gold transition-all text-left flex flex-col"
                >
                  <div className="aspect-square bg-gray-900/50 p-2 flex items-center justify-center">
                    <img
                      src={img.url}
                      alt={img.altText || img.filename}
                      className="max-w-full max-h-full object-contain rounded-lg"
                    />
                  </div>
                  <div className="p-3 border-t border-gray-800">
                    <p className="text-[11px] text-gray-300 font-medium truncate" title={img.filename}>
                      {img.filename}
                    </p>
                  </div>

                  <div className="absolute inset-0 bg-brand-gold/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="bg-brand-gold text-black text-xs font-bold px-3 py-1.5 rounded shadow-lg inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Select
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
