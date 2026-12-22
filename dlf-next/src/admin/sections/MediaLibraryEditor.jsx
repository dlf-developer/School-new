'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Upload,
  ImageIcon,
  Trash2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  Search,
  FileText,
  ArrowRightLeft,
  CheckCircle2,
} from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'

export default function MediaLibraryEditor({ currentUser }) {
  const [assets, setAssets] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' })
  const [copiedId, setCopiedId] = useState(null)

  const [scopeFilter, setScopeFilter] = useState('all')
  const [uploadScope, setUploadScope] = useState(
    currentUser?.schoolScope && currentUser.schoolScope !== 'all'
      ? currentUser.schoolScope
      : 'all'
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')

  // Replace existing asset state
  const [replacingAssetId, setReplacingAssetId] = useState(null)
  const replaceInputRef = useRef(null)
  const fileInputRef = useRef(null)

  // Global URL Find & Replace state
  const [oldUrlInput, setOldUrlInput] = useState('')
  const [newUrlInput, setNewUrlInput] = useState('')
  const [isSwapping, setIsSwapping] = useState(false)

  const fetchAssets = useCallback(async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams()
      if (scopeFilter !== 'all') params.set('scope', scopeFilter)
      if (typeFilter !== 'all') params.set('type', typeFilter)
      if (searchQuery.trim()) params.set('q', searchQuery.trim())

      const res = await fetch(`/api/media?${params.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      if (res.ok) {
        setAssets(json.assets || [])
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Failed to load media library.' })
    } finally {
      setIsLoading(false)
    }
  }, [scopeFilter, typeFilter, searchQuery])

  useEffect(() => {
    fetchAssets()
  }, [fetchAssets])

  const uploadFile = async (file) => {
    const isImage = file.type.startsWith('image/')
    const isPdf = file.type === 'application/pdf'
    if (!isImage && !isPdf) {
      setStatusMsg({
        type: 'error',
        text: 'Only image files (WebP, PNG, JPG, SVG, GIF) and PDFs are accepted.',
      })
      return
    }

    try {
      setIsUploading(true)
      setStatusMsg({ type: '', text: '' })

      const formData = new FormData()
      formData.append('file', file)
      formData.append('scope', uploadScope)
      formData.append('altText', file.name)

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Upload failed')
      }

      if (fileInputRef.current) fileInputRef.current.value = ''
      setStatusMsg({ type: 'success', text: `Uploaded ${file.name} successfully.` })
      await fetchAssets()
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Error uploading file.' })
    } finally {
      setIsUploading(false)
    }
  }

  const triggerReplaceAsset = (assetId) => {
    setReplacingAssetId(assetId)
    replaceInputRef.current?.click()
  }

  const handleReplaceFileSelected = async (e) => {
    const file = e.target?.files?.[0]
    if (!file || !replacingAssetId) return

    try {
      setIsUploading(true)
      setStatusMsg({ type: '', text: '' })

      const formData = new FormData()
      formData.append('file', file)
      formData.append('propagate', 'true')

      const res = await fetch(`/api/media/${replacingAssetId}/replace`, {
        method: 'PUT',
        body: formData,
      })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json.error || 'Failed to replace asset')
      }

      const count = json.propagation?.replacedOccurrences || 0
      setStatusMsg({
        type: 'success',
        text: `Replaced asset with ${file.name}. Updated ${count} database reference(s).`,
      })
      await fetchAssets()
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message })
    } finally {
      setReplacingAssetId(null)
      if (replaceInputRef.current) replaceInputRef.current.value = ''
      setIsUploading(false)
    }
  }

  const handleDelete = async (asset) => {
    if (asset.legacy) {
      setStatusMsg({
        type: 'error',
        text: 'Legacy baseline entries cannot be deleted here. Replace or upload a new asset instead.',
      })
      return
    }
    if (!window.confirm(`Delete "${asset.filename}" from the media library?`)) return

    try {
      const res = await fetch(`/api/media/${asset.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      setStatusMsg({ type: 'success', text: `Deleted ${asset.filename}.` })
      await fetchAssets()
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message })
    }
  }

  const handleGlobalSwap = async (e) => {
    e.preventDefault()
    if (!oldUrlInput.trim() || !newUrlInput.trim()) {
      setStatusMsg({ type: 'error', text: 'Enter both the existing URL and replacement URL.' })
      return
    }

    try {
      setIsSwapping(true)
      setStatusMsg({ type: '', text: '' })
      const res = await fetch('/api/media/swap-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldUrl: oldUrlInput.trim(), newUrl: newUrlInput.trim() }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'URL swap failed')

      setStatusMsg({
        type: 'success',
        text: `Replaced ${json.replacedOccurrences || 0} reference(s) across ${json.updatedDocuments || 0} document(s).`,
      })
      setOldUrlInput('')
      setNewUrlInput('')
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message })
    } finally {
      setIsSwapping(false)
    }
  }

  const copyUrl = (url, id) => {
    navigator.clipboard.writeText(url)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const scopeOptions = [
    { value: 'all', label: 'All Sites / Shared' },
    { value: 'dlf-sahibabad', label: 'DLPS Sahibabad' },
    { value: 'dlf-greater-noida', label: 'DLWS Greater Noida' },
    { value: 'master', label: 'Master Group' },
  ]

  const typeOptions = [
    { value: 'all', label: 'All File Types' },
    { value: 'image', label: 'Images Only' },
    { value: 'pdf', label: 'PDF Documents' },
  ]

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-gold/10 rounded-xl border border-brand-gold/20">
            <ImageIcon className="h-5 w-5 text-brand-gold" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">Media Library &amp; Asset Replacement</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Upload images or statutory PDFs, or replace any existing website image URL globally.
            </p>
          </div>
        </div>
      </div>

      {statusMsg.text && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Hidden input for replacing an existing asset */}
      <input
        type="file"
        ref={replaceInputRef}
        onChange={handleReplaceFileSelected}
        className="hidden"
        accept="image/*,application/pdf"
      />

      {/* Upload Zone */}
      <div className="bg-[#0a0a10] border border-gray-800/80 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-300">Upload New Asset</span>
          <div className="flex items-center gap-2 min-w-[220px]">
            <span className="text-[11px] text-gray-500 uppercase font-semibold shrink-0">Target Scope:</span>
            <CustomSelect
              className="flex-1"
              value={uploadScope}
              onChange={setUploadScope}
              options={scopeOptions}
            />
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setIsDragging(false)
            const file = e.dataTransfer?.files?.[0]
            if (file) uploadFile(file)
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center transition-all cursor-pointer min-h-[170px] ${
            isDragging
              ? 'border-brand-gold bg-brand-gold/5 scale-[1.01]'
              : 'border-gray-800 bg-[#07070c] hover:border-gray-700 hover:bg-gray-900/40'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => {
              const file = e.target?.files?.[0]
              if (file) uploadFile(file)
            }}
            className="hidden"
            accept="image/*,application/pdf"
          />

          {isUploading ? (
            <div className="flex flex-col items-center gap-3">
              <div className="h-8 w-8 border-2 border-brand-gold border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-semibold text-brand-gold uppercase tracking-widest">
                Processing Upload...
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2.5 text-center">
              <div className="h-11 w-11 rounded-full bg-gray-900 flex items-center justify-center border border-gray-800">
                <Upload className="h-5 w-5 text-brand-gold" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-200">Click to upload or drag &amp; drop</p>
                <p className="text-xs text-gray-500 mt-1">
                  WebP, PNG, JPG, SVG (max 8MB) or PDF (max 15MB)
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Global Find & Replace Image URL Utility */}
      <form
        onSubmit={handleGlobalSwap}
        className="bg-[#0a0a10] border border-gray-800/80 rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-gray-800/70 pb-3">
          <ArrowRightLeft className="h-4 w-4 text-brand-gold" />
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Global Image / File URL Swap
          </h3>
        </div>
        <p className="text-xs text-gray-400">
          Replace every occurrence of an existing image path (for example, <code className="text-brand-gold">/media/images/old.webp</code>) across all database sections and school profiles at once.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FieldEditor
            label="Existing URL to Replace"
            value={oldUrlInput}
            onChange={setOldUrlInput}
            placeholder="/media/images/old-photo.webp"
          />
          <FieldEditor
            label="New Replacement URL"
            value={newUrlInput}
            onChange={setNewUrlInput}
            placeholder="/api/media/file/all/new-photo.webp"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSwapping}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-gold/15 border border-brand-gold/40 text-brand-gold hover:bg-brand-gold/25 text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            {isSwapping ? 'Replacing Across DB...' : 'Replace Everywhere'}
          </button>
        </div>
      </form>

      {/* Filter Bar & Asset Grid */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-widest flex items-center gap-2">
            Library Assets
            <span className="bg-gray-800 text-gray-300 px-2.5 py-0.5 rounded-full text-[10px]">
              {assets.length}
            </span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full md:w-auto">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search assets..."
                className="w-full bg-[#12121a] border border-gray-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-brand-gold/60"
              />
            </div>
            <CustomSelect value={scopeFilter} onChange={setScopeFilter} options={scopeOptions} />
            <CustomSelect value={typeFilter} onChange={setTypeFilter} options={typeOptions} />
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-xs text-gray-500">Loading assets from MongoDB...</div>
        ) : assets.length === 0 ? (
          <div className="text-center py-12 border border-gray-800/60 rounded-2xl bg-[#0a0a0f]/50">
            <ImageIcon className="h-8 w-8 text-gray-600 mx-auto mb-3" />
            <p className="text-sm text-gray-400 font-medium">No matching assets found</p>
            <p className="text-xs text-gray-600 mt-1">Upload files above or adjust your filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {assets.map((asset) => {
              const isPdf = asset.mimeType === 'application/pdf' || asset.url?.endsWith('.pdf')
              return (
                <div
                  key={asset.id}
                  className="group relative bg-[#0a0a0f] rounded-xl border border-gray-800 overflow-hidden hover:border-brand-gold/50 transition-colors flex flex-col"
                >
                  <div className="aspect-square bg-gray-900/50 p-3 flex items-center justify-center relative">
                    {isPdf ? (
                      <div className="flex flex-col items-center gap-2 text-brand-gold">
                        <FileText className="h-10 w-10" />
                        <span className="text-[10px] uppercase font-bold tracking-wider">PDF Document</span>
                      </div>
                    ) : (
                      <img
                        src={asset.url}
                        alt={asset.altText || asset.filename}
                        className="max-w-full max-h-full object-contain rounded-lg"
                      />
                    )}
                    <span className="absolute top-2 left-2 text-[9px] px-2 py-0.5 rounded bg-black/75 border border-gray-700 text-gray-300 uppercase font-bold">
                      {asset.scope || 'all'}
                    </span>
                  </div>

                  <div className="p-3 border-t border-gray-800 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] text-gray-200 font-medium truncate" title={asset.filename}>
                        {asset.filename}
                      </p>
                      <p className="text-[10px] text-gray-500 truncate" title={asset.url}>
                        {asset.url}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => copyUrl(asset.url, asset.id)}
                        className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-gray-900 border border-gray-800 text-[10px] font-semibold text-gray-300 hover:text-white hover:border-gray-700 transition-colors"
                        title="Copy URL"
                      >
                        {copiedId === asset.id ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedId === asset.id ? 'Copied' : 'Copy'}
                      </button>

                      {!asset.legacy && (
                        <>
                          <button
                            type="button"
                            onClick={() => triggerReplaceAsset(asset.id)}
                            className="p-1.5 rounded-lg bg-brand-gold/10 border border-brand-gold/30 text-brand-gold hover:bg-brand-gold/20 transition-colors"
                            title="Replace file and update all DB references"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(asset)}
                            className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
                            title="Delete asset"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
