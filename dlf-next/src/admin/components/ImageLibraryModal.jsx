'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { ImageIcon, Search, Upload, CheckCircle2, AlertCircle } from 'lucide-react'
import CustomSelect from './CustomSelect'
import AdminModal from './AdminModal'

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'name-asc', label: 'Name (A to Z)' },
  { value: 'name-desc', label: 'Name (Z to A)' },
  { value: 'size-desc', label: 'Largest Size' },
]

export default function ImageLibraryModal({ isOpen, onClose, onSelect, scope = 'all' }) {
  const [assets, setAssets] = useState([])
  const [folders, setFolders] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, hasMore: false })
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [scopeFilter, setScopeFilter] = useState(scope || 'all')
  const [folderFilter, setFolderFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const fileInputRef = useRef(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 200)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const fetchAssets = useCallback(
    async (pageToLoad = 1, append = false) => {
      if (!isOpen) return
      try {
        if (append) setIsLoadingMore(true)
        else setIsLoading(true)

        const params = new URLSearchParams({
          type: 'image',
          page: String(pageToLoad),
          limit: '48',
          sort: sortBy,
        })
        if (scopeFilter !== 'all') params.set('scope', scopeFilter)
        if (folderFilter !== 'all') params.set('folder', folderFilter)
        if (debouncedSearch) params.set('q', debouncedSearch)

        const res = await fetch(`/api/media?${params.toString()}`, { cache: 'no-store' })
        const json = await res.json()
        if (res.ok) {
          if (append) {
            setAssets((prev) => {
              const seen = new Set(prev.map((a) => a.id))
              return [...prev, ...(json.assets || []).filter((a) => !seen.has(a.id))]
            })
          } else {
            setAssets(json.assets || [])
          }
          if (Array.isArray(json.folders)) setFolders(json.folders)
          if (json.pagination) setPagination(json.pagination)
        }
      } catch {
        // ignore
      } finally {
        setIsLoading(false)
        setIsLoadingMore(false)
      }
    },
    [isOpen, scopeFilter, folderFilter, sortBy, debouncedSearch]
  )

  useEffect(() => {
    fetchAssets(1, false)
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
      formData.append('slotKey', 'uploads')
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

  const folderOptions = [
    { value: 'all', label: 'All Folders' },
    ...folders.map((f) => ({ value: f, label: f })),
  ]

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title="Select or Upload Image"
      subtitle={`${pagination.total} image${pagination.total === 1 ? '' : 's'} available from dlf-media & uploads`}
      size="2xl"
      bodyClassName="flex-1 flex flex-col overflow-hidden p-0"
      footer={
        <div className="w-full flex items-center justify-between gap-3">
          <div>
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-brand-goldlight" />
              {isUploading ? 'Uploading...' : 'Quick Upload'}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
          >
            Close
          </button>
        </div>
      }
    >
      <div className="p-4 border-b border-gray-200 bg-white grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
        <div className="relative">
          <Search className="h-4 w-4 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name or folder..."
            className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-brand-charcoal placeholder:text-brand-muted/70 focus:outline-none focus:border-brand-greenDeep focus:ring-2 focus:ring-brand-greenDeep/15"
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
        <CustomSelect value={folderFilter} onChange={setFolderFilter} options={folderOptions} />
        <CustomSelect value={sortBy} onChange={setSortBy} options={SORT_OPTIONS} />
      </div>

      {uploadError && (
        <div className="mx-6 mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2 font-medium shrink-0">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{uploadError}</span>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 bg-brand-bg/50">
        {isLoading ? (
          <div className="text-center py-12 text-xs text-brand-muted font-medium">
            Loading images...
          </div>
        ) : assets.length === 0 ? (
          <div className="text-center py-12">
            <ImageIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-brand-charcoal font-semibold">No images found</p>
            <p className="text-xs text-brand-muted mt-1">
              Adjust your filters or use &ldquo;Quick Upload&rdquo; below.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {assets.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    onSelect(img.url)
                    onClose()
                  }}
                  className="group relative bg-white rounded-xl border border-gray-200 overflow-hidden hover:border-brand-greenDeep hover:shadow-md transition-all text-left flex flex-col cursor-pointer"
                >
                  <div className="aspect-square bg-brand-bg p-2 flex items-center justify-center">
                    <img
                      src={img.url}
                      alt={img.altText || img.filename}
                      loading="lazy"
                      className="max-w-full max-h-full object-contain rounded-lg"
                    />
                  </div>
                  <div className="p-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        className="text-xs text-brand-charcoal font-medium truncate"
                        title={img.filename}
                      >
                        {img.filename}
                      </p>
                      <p className="text-[10px] text-brand-muted truncate" title={img.slotKey}>
                        {img.slotKey || 'root'}
                      </p>
                    </div>
                    <CheckCircle2 className="h-3.5 w-3.5 text-brand-greenDeep opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </div>
                </button>
              ))}
            </div>

            {pagination.hasMore && (
              <div className="flex justify-center pt-5">
                <button
                  type="button"
                  disabled={isLoadingMore}
                  onClick={() => fetchAssets(pagination.page + 1, true)}
                  className="px-5 py-2 rounded-xl bg-white border border-brand-greenDeep/25 text-brand-greenDeep hover:bg-brand-greenDeep/8 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isLoadingMore
                    ? 'Loading...'
                    : `Load More (${pagination.total - assets.length} remaining)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </AdminModal>
  )
}
