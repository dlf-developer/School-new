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
  Film,
  Play,
  ExternalLink,
  X,
  FolderOpen,
  Edit3,
  Save,
} from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'
import AdminModal from '../components/AdminModal'
import { useFeedback } from '../context/FeedbackContext'

function formatBytes(bytes) {
  const num = Number(bytes) || 0
  if (num <= 0) return ''
  if (num < 1024) return `${num} B`
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(num >= 100 * 1024 ? 0 : 1)} KB`
  return `${(num / (1024 * 1024)).toFixed(1)} MB`
}

const SCOPE_OPTIONS = [
  { value: 'all', label: 'All Sites / Shared' },
  { value: 'dlf-sahibabad', label: 'DLPS Sahibabad' },
  { value: 'dlf-greater-noida', label: 'DLWS Greater Noida' },
  { value: 'master', label: 'Master Group' },
]

const SOURCE_OPTIONS = [
  { value: 'all', label: 'All Sources' },
  { value: 'dlf-media', label: 'dlf-media (Synced)' },
  { value: 'production', label: 'Production Uploads' },
  { value: 'dev', label: 'Dev Uploads' },
]

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'name-asc', label: 'Name (A to Z)' },
  { value: 'name-desc', label: 'Name (Z to A)' },
  { value: 'size-desc', label: 'Largest Size' },
  { value: 'size-asc', label: 'Smallest Size' },
]

const TYPE_TABS = [
  { id: 'all', label: 'All Media', icon: FolderOpen },
  { id: 'image', label: 'Images', icon: ImageIcon },
  { id: 'video', label: 'Videos', icon: Film },
  { id: 'pdf', label: 'PDFs', icon: FileText },
]

export default function MediaLibraryEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const [assets, setAssets] = useState([])
  const [counts, setCounts] = useState({ all: 0, image: 0, video: 0, pdf: 0 })
  const [sourceCounts, setSourceCounts] = useState({
    all: 0,
    'dlf-media': 0,
    production: 0,
    dev: 0,
  })
  const [folders, setFolders] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, hasMore: false })

  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isCleaningDev, setIsCleaningDev] = useState(false)
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' })
  const [copiedId, setCopiedId] = useState(null)

  const [scopeFilter, setScopeFilter] = useState('all')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [folderFilter, setFolderFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const [uploadScope, setUploadScope] = useState(
    currentUser?.schoolScope && currentUser.schoolScope !== 'all'
      ? currentUser.schoolScope
      : 'all'
  )

  const [previewAsset, setPreviewAsset] = useState(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showSwapTool, setShowSwapTool] = useState(false)
  const [editingMetaAsset, setEditingMetaAsset] = useState(null)
  const [metaDraft, setMetaDraft] = useState({ altText: '', scope: 'all', slotKey: '' })
  const [isSavingMeta, setIsSavingMeta] = useState(false)

  // Replace existing asset state
  const [replacingAssetId, setReplacingAssetId] = useState(null)
  const replaceInputRef = useRef(null)
  const fileInputRef = useRef(null)

  // Global URL Find & Replace state
  const [oldUrlInput, setOldUrlInput] = useState('')
  const [newUrlInput, setNewUrlInput] = useState('')
  const [isSwapping, setIsSwapping] = useState(false)

  // Debounce search input for snappy API queries
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim())
    }, 220)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const fetchAssets = useCallback(
    async (pageToLoad = 1, append = false) => {
      try {
        if (append) setIsLoadingMore(true)
        else setIsLoading(true)

        const params = new URLSearchParams({
          page: String(pageToLoad),
          limit: '60',
          sort: sortBy,
        })
        if (scopeFilter !== 'all') params.set('scope', scopeFilter)
        if (sourceFilter !== 'all') params.set('source', sourceFilter)
        if (folderFilter !== 'all') params.set('folder', folderFilter)
        if (typeFilter !== 'all') params.set('type', typeFilter)
        if (debouncedSearch) params.set('q', debouncedSearch)

        const res = await fetch(`/api/media?${params.toString()}`, { cache: 'no-store' })
        const json = await res.json()
        if (!res.ok) throw new Error(json.error || 'Failed to load media library.')

        if (append) {
          setAssets((prev) => {
            const seen = new Set(prev.map((a) => a.id))
            return [...prev, ...(json.assets || []).filter((a) => !seen.has(a.id))]
          })
        } else {
          setAssets(json.assets || [])
        }
        if (json.counts) setCounts(json.counts)
        if (json.sourceCounts) setSourceCounts(json.sourceCounts)
        if (Array.isArray(json.folders)) setFolders(json.folders)
        if (json.pagination) setPagination(json.pagination)
      } catch (err) {
        setStatusMsg({ type: 'error', text: err.message || 'Failed to load media library.' })
      } finally {
        setIsLoading(false)
        setIsLoadingMore(false)
      }
    },
    [scopeFilter, sourceFilter, folderFilter, typeFilter, sortBy, debouncedSearch]
  )

  useEffect(() => {
    fetchAssets(1, false)
  }, [fetchAssets])

  const openEditMetaModal = (asset) => {
    setEditingMetaAsset(asset)
    setMetaDraft({
      altText: asset.altText || '',
      scope: asset.scope || 'all',
      slotKey: asset.slotKey || '',
    })
  }

  const handleSaveMeta = async () => {
    if (!editingMetaAsset) return
    try {
      setIsSavingMeta(true)
      const res = await fetch(`/api/media/${editingMetaAsset.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(metaDraft),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Failed to update metadata.')
      setAssets((prev) =>
        prev.map((a) => (a.id === editingMetaAsset.id ? { ...a, ...json.asset } : a))
      )
      setEditingMetaAsset(null)
      toast.success('Media metadata updated.')
    } catch (err) {
      toast.error(err.message || 'Failed to update metadata.')
    } finally {
      setIsSavingMeta(false)
    }
  }

  const uploadFile = async (file) => {
    const mime = file.type || ''
    const isImage = mime.startsWith('image/')
    const isVideo = mime.startsWith('video/')
    const isPdf = mime === 'application/pdf'
    if (!isImage && !isVideo && !isPdf) {
      setStatusMsg({
        type: 'error',
        text: 'Allowed files: Images (WebP, AVIF, PNG, JPG, GIF, SVG), Videos (MP4, WebM, MOV, OGG), and PDFs.',
      })
      return
    }

    try {
      setIsUploading(true)
      setStatusMsg({ type: '', text: '' })

      const formData = new FormData()
      formData.append('file', file)
      formData.append('scope', uploadScope)
      formData.append('slotKey', isVideo ? 'videos' : isPdf ? 'documents' : 'uploads')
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
      setStatusMsg({ type: 'success', text: `Uploaded ${file.name} to Media Library.` })
      toast.success(`Uploaded ${file.name} to Media Library.`)
      setShowUploadModal(false)
      await fetchAssets(1, false)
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

    const ok = await confirm({
      title: 'Replace Media File?',
      message: `Replace this asset with "${file.name}" and automatically update all references across MongoDB documents?`,
      confirmLabel: 'Replace & Update DB',
      cancelLabel: 'Cancel',
      tone: 'danger',
    })
    if (!ok) {
      setReplacingAssetId(null)
      if (replaceInputRef.current) replaceInputRef.current.value = ''
      return
    }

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
      await fetchAssets(1, false)
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message })
    } finally {
      setReplacingAssetId(null)
      if (replaceInputRef.current) replaceInputRef.current.value = ''
      setIsUploading(false)
    }
  }

  const handleDelete = async (asset) => {
    if (asset.legacy || asset.source === 'dlf-media') {
      setStatusMsg({
        type: 'error',
        text: 'Synced dlf-media files are protected from deletion here to prevent breaking live pages.',
      })
      return
    }
    const ok = await confirm({
      title: 'Delete Media File?',
      message: `Delete "${asset.filename}" from the Media Library and storage?`,
      confirmLabel: 'Delete File',
      tone: 'danger',
    })
    if (!ok) return

    try {
      const res = await fetch(`/api/media/${asset.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      setStatusMsg({ type: 'success', text: `Deleted ${asset.filename}.` })
      toast.success(`Deleted ${asset.filename}.`)
      await fetchAssets(1, false)
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message })
      toast.error(err.message)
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
      toast.success(`Replaced ${json.replacedOccurrences || 0} reference(s).`)
      setShowSwapTool(false)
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

  const folderOptions = [
    { value: 'all', label: 'All Folders' },
    ...folders.map((f) => ({ value: f, label: f })),
  ]

  const handleCleanupDev = async () => {
    const devCount = sourceCounts.dev || 0
    if (devCount === 0) return
    const ok = await confirm({
      title: 'Delete All Dev Uploads?',
      message: `Delete all ${devCount} dev-uploaded file(s) from MongoDB and local storage? Synced dlf-media and production files will NOT be touched.`,
      confirmLabel: 'Delete Dev Files',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsCleaningDev(true)
      setStatusMsg({ type: '', text: '' })
      const res = await fetch('/api/media/cleanup-dev', { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to delete dev uploads.')
      const msg = `Deleted ${json.deletedCount || 0} dev upload(s). Synced dlf-media files are untouched.`
      setStatusMsg({ type: 'success', text: msg })
      toast.success(msg)
      if (sourceFilter === 'dev') setSourceFilter('all')
      await fetchAssets(1, false)
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to delete dev uploads.' })
      toast.error(err.message || 'Failed to delete dev uploads.')
    } finally {
      setIsCleaningDev(false)
    }
  }

  const hasActiveFilters =
    scopeFilter !== 'all' ||
    sourceFilter !== 'all' ||
    folderFilter !== 'all' ||
    typeFilter !== 'all' ||
    Boolean(searchQuery.trim()) ||
    sortBy !== 'newest'

  const resetFilters = () => {
    setScopeFilter('all')
    setSourceFilter('all')
    setFolderFilter('all')
    setTypeFilter('all')
    setSortBy('newest')
    setSearchQuery('')
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-greenDeep/8 rounded-xl border border-brand-greenDeep/15">
            <ImageIcon className="h-5 w-5 text-brand-greenDeep" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-brand-charcoal tracking-wide">
              Media Library
            </h2>
            <p className="text-xs text-brand-muted mt-0.5">
              Browse all images, videos, and PDFs from dlf-media and admin uploads in one place.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowSwapTool(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:border-brand-greenDeep/40 hover:text-brand-greenDeep transition-colors cursor-pointer"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
            URL Swap Tool
          </button>
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Upload className="h-4 w-4 text-brand-goldlight" />
            Upload Media
          </button>
        </div>
      </div>

      {statusMsg.text && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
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
        accept="image/*,video/*,application/pdf"
      />

      {/* Upload Media Modal */}
      <AdminModal
        isOpen={showUploadModal}
        onClose={() => !isUploading && setShowUploadModal(false)}
        title="Upload New Media"
        subtitle="Files are uploaded directly into the central Media Library and MongoDB."
        size="lg"
        footer={
          <button
            type="button"
            onClick={() => setShowUploadModal(false)}
            disabled={isUploading}
            className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer disabled:opacity-50"
          >
            Close
          </button>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-brand-muted uppercase font-semibold shrink-0">
              Scope:
            </span>
            <CustomSelect
              className="flex-1"
              value={uploadScope}
              onChange={setUploadScope}
              options={SCOPE_OPTIONS}
            />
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
            className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center gap-3 transition-colors cursor-pointer ${
              isDragging
                ? 'border-brand-greenDeep bg-brand-greenDeep/5'
                : 'border-gray-300 bg-brand-bg/60 hover:border-brand-greenDeep/50 hover:bg-brand-greenDeep/[0.03]'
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
              accept="image/*,video/*,application/pdf"
            />

            {isUploading ? (
              <div className="flex items-center gap-3 py-2">
                <div className="h-6 w-6 border-2 border-brand-greenDeep border-t-transparent rounded-full animate-spin" />
                <p className="text-xs font-semibold text-brand-greenDeep uppercase tracking-widest">
                  Uploading to Library...
                </p>
              </div>
            ) : (
              <>
                <div className="h-12 w-12 rounded-full bg-white flex items-center justify-center border border-brand-greenDeep/20 shadow-sm shrink-0">
                  <Upload className="h-5 w-5 text-brand-greenDeep" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-brand-charcoal">
                    Click to choose a file or drag &amp; drop here
                  </p>
                  <p className="text-xs text-brand-muted mt-1">
                    Images (WebP, AVIF, PNG, JPG, GIF, SVG max 8MB) &middot; Videos (MP4, WebM, MOV max 50MB) &middot; PDFs (max 15MB)
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </AdminModal>

      {/* Global URL Swap Modal */}
      <AdminModal
        isOpen={showSwapTool}
        onClose={() => !isSwapping && setShowSwapTool(false)}
        title="Global Image / File URL Swap"
        subtitle="Replace every occurrence of an existing media URL across all database sections and school profiles."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowSwapTool(false)}
              disabled={isSwapping}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleGlobalSwap}
              disabled={isSwapping}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <ArrowRightLeft className="h-3.5 w-3.5 text-brand-goldlight" />
              {isSwapping ? 'Replacing Across DB...' : 'Replace Everywhere'}
            </button>
          </>
        }
      >
        <form onSubmit={handleGlobalSwap} className="space-y-4">
          <p className="text-xs text-brand-muted">
            Example:{' '}
            <code className="px-1.5 py-0.5 rounded bg-brand-bg text-brand-greenDeep border border-brand-greenDeep/15 font-mono text-[11px]">
              /media/images/old.webp
            </code>
          </p>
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
        </form>
      </AdminModal>

      {/* Type Tabs + Filters + Search + Sort */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-2xl p-4 space-y-4">
        {/* Type Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            {TYPE_TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = typeFilter === tab.id
              const count = counts[tab.id] ?? 0
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
                    isActive
                      ? 'bg-brand-greenDeep border-brand-greenDeep text-white shadow-sm'
                      : 'bg-brand-bg/60 border-gray-200 text-brand-charcoal hover:border-brand-greenDeep/40 hover:text-brand-greenDeep'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-white text-brand-muted border border-gray-200'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {sourceCounts.dev > 0 && currentUser?.role === 'superadmin' && (
              <button
                type="button"
                disabled={isCleaningDev}
                onClick={handleCleanupDev}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {isCleaningDev
                  ? 'Deleting Dev Files...'
                  : `Delete All Dev Uploads (${sourceCounts.dev})`}
              </button>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-brand-muted hover:text-brand-greenDeep inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Search + Source + Scope + Folder + Sort Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, folder, URL..."
              className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-8 py-2.5 text-xs text-brand-charcoal placeholder:text-brand-muted/70 focus:outline-none focus:border-brand-greenDeep focus:ring-2 focus:ring-brand-greenDeep/10"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-charcoal cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <CustomSelect
            value={sourceFilter}
            onChange={setSourceFilter}
            options={SOURCE_OPTIONS.map((opt) => ({
              ...opt,
              label:
                opt.value === 'all'
                  ? `All Sources (${sourceCounts.all})`
                  : `${opt.label} (${sourceCounts[opt.value] ?? 0})`,
            }))}
          />
          <CustomSelect value={scopeFilter} onChange={setScopeFilter} options={SCOPE_OPTIONS} />
          <CustomSelect value={folderFilter} onChange={setFolderFilter} options={folderOptions} />
          <CustomSelect value={sortBy} onChange={setSortBy} options={SORT_OPTIONS} />
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-brand-muted px-1">
        <span>
          Showing <strong className="text-brand-charcoal">{assets.length}</strong> of{' '}
          <strong className="text-brand-charcoal">{pagination.total}</strong> asset
          {pagination.total === 1 ? '' : 's'}
        </span>
        {debouncedSearch && (
          <span>
            Matching &ldquo;<strong className="text-brand-charcoal">{debouncedSearch}</strong>&rdquo;
          </span>
        )}
      </div>

      {/* Asset Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden h-64"
            >
              <div className="h-44 bg-brand-bg" />
              <div className="p-3 space-y-2">
                <div className="h-3 bg-gray-100 rounded w-3/4" />
                <div className="h-2.5 bg-gray-100 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : assets.length === 0 ? (
        <div className="text-center py-14 border border-gray-200 rounded-2xl bg-white">
          <ImageIcon className="h-9 w-9 text-brand-muted/50 mx-auto mb-3" />
          <p className="text-sm text-brand-charcoal font-semibold">No matching media found</p>
          <p className="text-xs text-brand-muted mt-1">
            Try clearing your filters or uploading a new image, video, or PDF above.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {assets.map((asset) => {
              const mime = (asset.mimeType || '').toLowerCase()
              const isPdf = mime === 'application/pdf' || asset.url?.toLowerCase().endsWith('.pdf')
              const isVideo =
                mime.startsWith('video/') || /\.(mp4|webm|mov|ogv)$/i.test(asset.url || '')
              const isSynced = asset.legacy || asset.source === 'dlf-media'
              const sizeLabel = formatBytes(asset.sizeBytes)

              return (
                <div
                  key={asset.id}
                  className="bg-white rounded-xl border border-brand-greenDeep/12 shadow-sm overflow-hidden hover:border-brand-greenDeep/40 hover:shadow-md transition-all flex flex-col"
                >
                  {/* Preview Area */}
                  <div className="aspect-square bg-brand-bg p-2.5 flex items-center justify-center relative overflow-hidden">
                    {isPdf ? (
                      <div className="flex flex-col items-center gap-2 text-brand-greenDeep">
                        <FileText className="h-10 w-10" />
                        <span className="text-[10px] uppercase font-bold tracking-wider">
                          PDF Document
                        </span>
                      </div>
                    ) : isVideo ? (
                      <button
                        type="button"
                        onClick={() => setPreviewAsset(asset)}
                        className="w-full h-full relative rounded-lg overflow-hidden bg-brand-charcoal flex items-center justify-center cursor-pointer"
                        aria-label={`Preview ${asset.filename}`}
                      >
                        <video
                          src={asset.url}
                          preload="metadata"
                          muted
                          className="w-full h-full object-cover opacity-85"
                        />
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="w-10 h-10 rounded-full bg-white/95 text-brand-greenDeep shadow-lg flex items-center justify-center">
                            <Play className="h-4 w-4 ml-0.5 fill-brand-greenDeep" />
                          </span>
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPreviewAsset(asset)}
                        className="w-full h-full flex items-center justify-center cursor-pointer"
                        aria-label={`Preview ${asset.filename}`}
                      >
                        <img
                          src={asset.url}
                          alt={asset.altText || asset.filename}
                          loading="lazy"
                          className="max-w-full max-h-full object-contain rounded-lg"
                        />
                      </button>
                    )}

                    {/* Top Badges */}
                    <div className="absolute top-2 left-2 flex items-center gap-1">
                      <span className="text-[9px] px-2 py-0.5 rounded bg-white/95 border border-gray-200 text-brand-charcoal uppercase font-bold shadow-sm">
                        {isVideo ? 'VIDEO' : isPdf ? 'PDF' : asset.scope === 'all' ? 'SHARED' : asset.scope.replace('dlf-', '')}
                      </span>
                      {asset.source === 'dev' && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 uppercase font-bold shadow-sm">
                          DEV
                        </span>
                      )}
                    </div>

                    {sizeLabel && (
                      <span className="absolute bottom-2 right-2 text-[9px] px-1.5 py-0.5 rounded bg-white/95 border border-gray-200 text-brand-muted font-semibold shadow-sm">
                        {sizeLabel}
                      </span>
                    )}
                  </div>

                  {/* Metadata & Actions */}
                  <div className="p-3 border-t border-gray-100 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <p
                        className="text-[11px] text-brand-charcoal font-semibold truncate"
                        title={asset.filename}
                      >
                        {asset.filename}
                      </p>
                      <p
                        className="text-[10px] text-brand-muted truncate"
                        title={asset.slotKey || asset.url}
                      >
                        {asset.slotKey || 'root'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => copyUrl(asset.url, asset.id)}
                        className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-brand-bg border border-gray-200 text-[10px] font-semibold text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/30 transition-colors cursor-pointer"
                        title="Copy URL"
                      >
                        {copiedId === asset.id ? (
                          <Check className="h-3 w-3 text-emerald-700" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedId === asset.id ? 'Copied' : 'Copy'}
                      </button>

                      <a
                        href={asset.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-white border border-gray-200 text-brand-muted hover:text-brand-greenDeep hover:border-brand-greenDeep/30 transition-colors"
                        title="Open file in new tab"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>

                      <button
                        type="button"
                        onClick={() => openEditMetaModal(asset)}
                        className="p-1.5 rounded-lg bg-white border border-gray-200 text-brand-muted hover:text-brand-greenDeep hover:border-brand-greenDeep/30 transition-colors cursor-pointer"
                        title="Edit metadata (alt text, scope, folder)"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>

                      {!isSynced && (
                        <>
                          <button
                            type="button"
                            onClick={() => triggerReplaceAsset(asset.id)}
                            className="p-1.5 rounded-lg bg-brand-greenDeep/8 border border-brand-greenDeep/25 text-brand-greenDeep hover:bg-brand-greenDeep/15 transition-colors cursor-pointer"
                            title="Replace file and update all DB references"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(asset)}
                            className="p-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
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

          {pagination.hasMore && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                disabled={isLoadingMore}
                onClick={() => fetchAssets(pagination.page + 1, true)}
                className="px-6 py-2.5 rounded-xl bg-white border border-brand-greenDeep/25 text-brand-greenDeep hover:bg-brand-greenDeep/8 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isLoadingMore
                  ? 'Loading More...'
                  : `Load More (${pagination.total - assets.length} remaining)`}
              </button>
            </div>
          )}
        </>
      )}

      {/* Edit Metadata Modal */}
      <AdminModal
        isOpen={Boolean(editingMetaAsset)}
        onClose={() => setEditingMetaAsset(null)}
        isDirty={
          Boolean(editingMetaAsset) &&
          (metaDraft.altText !== (editingMetaAsset.altText || '') ||
            metaDraft.scope !== (editingMetaAsset.scope || 'all') ||
            metaDraft.slotKey !== (editingMetaAsset.slotKey || ''))
        }
        title="Edit Media Metadata"
        subtitle={editingMetaAsset ? editingMetaAsset.filename : ''}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingMetaAsset(null)}
              disabled={isSavingMeta}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveMeta}
              disabled={isSavingMeta}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5 text-brand-goldlight" />
              {isSavingMeta ? 'Saving...' : 'Save Info'}
            </button>
          </>
        }
      >
        {editingMetaAsset && (
          <div className="space-y-4">
            <FieldEditor
              label="Alt Text / Description"
              value={metaDraft.altText}
              onChange={(v) => setMetaDraft((p) => ({ ...p, altText: v }))}
              placeholder="Describe the image or document for SEO & accessibility"
            />
            <FieldEditor
              label="Folder / Slot Tag"
              value={metaDraft.slotKey}
              onChange={(v) => setMetaDraft((p) => ({ ...p, slotKey: v }))}
              placeholder="e.g. images/campus"
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-brand-charcoal">
                Branch Scope
              </label>
              <CustomSelect
                value={metaDraft.scope}
                onChange={(v) => setMetaDraft((p) => ({ ...p, scope: v }))}
                options={SCOPE_OPTIONS}
              />
            </div>
          </div>
        )}
      </AdminModal>

      {/* Preview Lightbox Modal — Unified on AdminModal */}
      <AdminModal
        isOpen={Boolean(previewAsset)}
        onClose={() => setPreviewAsset(null)}
        title={previewAsset?.filename || 'Preview'}
        subtitle={
          previewAsset
            ? `${previewAsset.url}${formatBytes(previewAsset.sizeBytes) ? ` · ${formatBytes(previewAsset.sizeBytes)}` : ''}`
            : ''
        }
        size="2xl"
        bodyClassName="flex-1 bg-brand-charcoal flex items-center justify-center p-4 min-h-[300px] overflow-auto"
        footer={
          <button
            type="button"
            onClick={() => setPreviewAsset(null)}
            className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
          >
            Close Preview
          </button>
        }
      >
        {previewAsset &&
          ((previewAsset.mimeType || '').startsWith('video/') ||
          /\.(mp4|webm|mov|ogv)$/i.test(previewAsset.url || '') ? (
            <video
              src={previewAsset.url}
              controls
              autoPlay
              className="max-w-full max-h-[68dvh] rounded-lg"
            />
          ) : (
            <img
              src={previewAsset.url}
              alt={previewAsset.altText || previewAsset.filename}
              className="max-w-full max-h-[68dvh] object-contain rounded-lg"
            />
          ))}
      </AdminModal>
    </div>
  )
}
