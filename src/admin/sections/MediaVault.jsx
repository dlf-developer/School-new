import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
  UploadCloud,
  Film,
  Image as ImageIcon,
  FileText,
  Copy,
  Check,
  Trash2,
  Search,
  Lock,
  LogOut,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Loader2,
  Eye,
  FolderOpen,
  ShieldCheck,
  X,
  ArrowLeft,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import CustomSelect from '../../components/CustomSelect'
import SmartVideo from '../../components/SmartVideo'

const STORAGE_TOKEN_KEY = 'dlf_media_token'

const TYPE_OPTIONS = [
  { value: 'all', label: 'All Media Types' },
  { value: 'video', label: 'Videos (Adaptive HLS)' },
  { value: 'image', label: 'Images (WebP / AVIF)' },
  { value: 'document', label: 'Documents (PDF)' },
]

const SORT_OPTIONS = [
  { value: 'recent', label: 'Recently Updated' },
  { value: 'name', label: 'Name (A to Z)' },
  { value: 'size', label: 'Largest File Size' },
]

function sanitizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function detectFileKind(file) {
  if (!file) return null
  const name = (file.name || '').toLowerCase()
  if (file.type.startsWith('video/') || /\.(mp4|mov|m4v|webm|mkv)$/.test(name)) return 'video'
  if (file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|avif|gif)$/.test(name)) return 'image'
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return 'document'
  return null
}

function getPreviewTargetUrl(kind, slug) {
  const safe = slug || 'your-name'
  if (kind === 'video') return `/media/videos/${safe}/master.m3u8`
  if (kind === 'image') return `/media/images/${safe}.webp`
  if (kind === 'document') return `/media/documents/${safe}.pdf`
  return `/media/.../${safe}`
}

export default function MediaVault({ standalone = false }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(STORAGE_TOKEN_KEY) || '')
  const [passwordInput, setPasswordInput] = useState('')
  const [authError, setAuthError] = useState('')
  const [isAuthenticating, setIsAuthenticating] = useState(false)

  const [items, setItems] = useState([])
  const [counts, setCounts] = useState({ total: 0, video: 0, image: 0, document: 0 })
  const [isLoadingList, setIsLoadingList] = useState(true)
  const [listError, setListError] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [sortBy, setSortBy] = useState('recent')

  const [selectedFile, setSelectedFile] = useState(null)
  const [customSlug, setCustomSlug] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [uploadPhase, setUploadPhase] = useState('idle') // idle | uploading | processing | done | error
  const [uploadPercent, setUploadPercent] = useState(0)
  const [uploadError, setUploadError] = useState('')
  const [lastUploaded, setLastUploaded] = useState(null)

  const [copiedKey, setCopiedKey] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState('')
  const [deletingId, setDeletingId] = useState('')
  const [previewItem, setPreviewItem] = useState(null)

  const fileInputRef = useRef(null)

  const fetchMediaList = useCallback(async () => {
    setIsLoadingList(true)
    setListError('')
    try {
      const res = await fetch('/api/media/list', { cache: 'no-store' })
      if (!res.ok) {
        throw new Error(`Failed to fetch media vault (${res.status})`)
      }
      const data = await res.json()
      setItems(Array.isArray(data.items) ? data.items : [])
      if (data.counts) {
        setCounts(data.counts)
      }
    } catch (err) {
      setListError(err.message || 'Unable to load media library')
    } finally {
      setIsLoadingList(false)
    }
  }, [])

  useEffect(() => {
    if (token) {
      fetchMediaList()
    }
  }, [token, fetchMediaList])

  const handleUnlock = async (e) => {
    e.preventDefault()
    if (!passwordInput.trim()) return
    setAuthError('')
    setIsAuthenticating(true)
    try {
      const res = await fetch('/api/media/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput.trim() }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok || !data.token) {
        throw new Error(data.error || 'Invalid access password or token')
      }
      sessionStorage.setItem(STORAGE_TOKEN_KEY, data.token)
      setToken(data.token)
      setPasswordInput('')
    } catch (err) {
      setAuthError(err.message || 'Authentication failed')
    } finally {
      setIsAuthenticating(false)
    }
  }

  const handleLock = () => {
    sessionStorage.removeItem(STORAGE_TOKEN_KEY)
    setToken('')
    setLastUploaded(null)
  }

  const handleChooseFile = (file) => {
    if (!file) return
    const kind = detectFileKind(file)
    if (!kind) {
      setUploadError('Unsupported format. Use MP4, MOV, WebM, MKV, JPG, PNG, WebP, AVIF, or PDF.')
      return
    }
    setUploadError('')
    setUploadPhase('idle')
    setLastUploaded(null)
    setSelectedFile(file)
    setCustomSlug(sanitizeSlug(file.name))
  }

  const pollJobStatus = async (jobId) => {
    for (let attempt = 0; attempt < 180; attempt++) {
      await new Promise((r) => setTimeout(r, 1500))
      const res = await fetch(`/api/media/status?job=${encodeURIComponent(jobId)}`, {
        cache: 'no-store',
      })
      if (!res.ok) continue
      const data = await res.json()
      if (data.status === 'ready') {
        return data
      }
      if (data.status === 'error') {
        throw new Error(data.error || 'Server optimization failed')
      }
    }
    throw new Error('Server processing timed out after 4.5 minutes')
  }

  const startUpload = async () => {
    if (!selectedFile || !token) return
    const finalSlug = sanitizeSlug(customSlug || selectedFile.name)
    if (!finalSlug) {
      setUploadError('Please enter a valid asset name using letters or numbers.')
      return
    }

    setUploadError('')
    setUploadPhase('uploading')
    setUploadPercent(0)
    setLastUploaded(null)

    const url = `/api/media/upload?filename=${encodeURIComponent(selectedFile.name)}&slug=${encodeURIComponent(finalSlug)}&async=1`

    try {
      const uploadResponse = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', url, true)
        xhr.setRequestHeader('x-admin-token', token)
        xhr.setRequestHeader('Content-Type', 'application/octet-stream')

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && event.total > 0) {
            setUploadPercent(Math.round((event.loaded / event.total) * 100))
          }
        }

        xhr.onload = () => {
          let parsed = null
          try {
            parsed = JSON.parse(xhr.responseText || '{}')
          } catch {
            reject(new Error(`Invalid server response (${xhr.status})`))
            return
          }
          if (xhr.status === 401) {
            sessionStorage.removeItem(STORAGE_TOKEN_KEY)
            setToken('')
            reject(new Error('Session expired. Please sign in again.'))
            return
          }
          if (xhr.status >= 400 || !parsed.ok) {
            reject(new Error(parsed.error || `Upload failed (${xhr.status})`))
            return
          }
          resolve(parsed)
        }

        xhr.onerror = () => reject(new Error('Network error while uploading file'))
        xhr.send(selectedFile)
      })

      setUploadPercent(100)
      let finalResult = uploadResponse
      if (uploadResponse.status === 'processing' && uploadResponse.jobId) {
        setUploadPhase('processing')
        finalResult = await pollJobStatus(uploadResponse.jobId)
      }

      setUploadPhase('done')
      setLastUploaded(finalResult)
      setSelectedFile(null)
      setCustomSlug('')
      if (fileInputRef.current) fileInputRef.current.value = ''
      await fetchMediaList()
    } catch (err) {
      setUploadPhase('error')
      setUploadError(err.message || 'Upload failed')
    }
  }

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? '' : prev))
      }, 2000)
    } catch {
      setUploadError('Clipboard copy failed. Please copy the URL manually.')
    }
  }

  const handleDeleteItem = async (item) => {
    setDeletingId(item.id)
    setListError('')
    try {
      const qs =
        item.type === 'video'
          ? `type=video&slug=${encodeURIComponent(item.slug)}`
          : `path=${encodeURIComponent(item.path)}`
      const res = await fetch(`/api/media/delete?${qs}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': token },
      })
      const data = await res.json()
      if (res.status === 401) {
        sessionStorage.removeItem(STORAGE_TOKEN_KEY)
        setToken('')
        return
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Delete failed')
      }
      setConfirmDeleteId('')
      if (previewItem?.id === item.id) setPreviewItem(null)
      await fetchMediaList()
    } catch (err) {
      setListError(err.message || 'Unable to delete item')
    } finally {
      setDeletingId('')
    }
  }

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = items.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q)
      )
    })

    const sorted = [...list]
    if (sortBy === 'name') {
      sorted.sort((a, b) => a.name.localeCompare(b.name))
    } else if (sortBy === 'size') {
      sorted.sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0))
    } else {
      sorted.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
    }
    return sorted
  }, [items, searchQuery, typeFilter, sortBy])

  const selectedKind = detectFileKind(selectedFile)

  if (!token) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl p-8 shadow-2xl shadow-black/60">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-11 w-11 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">DLF Media Vault</h1>
              <p className="text-xs text-slate-400">
                Protected server upload studio for videos, WebP images, and PDFs
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            {authError && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Media Vault Password or Token
              </label>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter upload access key"
                autoFocus
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={isAuthenticating}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-950/50 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isAuthenticating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying Access...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Unlock Media Vault
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <Link to="/" className="hover:text-white transition-colors flex items-center gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Website
            </Link>
            <Link to="/admin" className="hover:text-indigo-400 transition-colors">
              Open CMS Admin
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={standalone ? 'min-h-screen bg-slate-950 text-slate-100 font-sans' : 'text-slate-100 font-sans'}>
      {standalone && (
        <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white shrink-0 shadow-lg shadow-indigo-500/20">
                <FolderOpen className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-white truncate">
                  DLF Media Vault
                </h1>
                <p className="text-[11px] text-slate-400 truncate">
                  Server Upload Studio (/www/wwwroot/dlf-media)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                to="/admin"
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-colors"
              >
                CMS Admin
              </Link>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-colors hidden sm:inline-flex items-center gap-1.5"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Live Site
              </a>
              <button
                type="button"
                onClick={handleLock}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-red-500/40 hover:text-red-300 text-xs font-medium text-slate-300 transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <LogOut className="h-3.5 w-3.5" />
                Lock
              </button>
            </div>
          </div>
        </header>
      )}

      <div className={standalone ? 'max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8' : 'space-y-8'}>
        {/* Top Header & Quick Stats */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-[11px] font-semibold mb-2">
              <Sparkles className="h-3.5 w-3.5" />
              Auto-Optimized Server Delivery
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Upload Media & Copy Ready-to-Use URLs
            </h2>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              Upload videos (auto-encoded to 360p/720p adaptive HLS), images (converted to WebP), or PDFs directly to the server without storing files locally.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5">
              <Film className="h-3.5 w-3.5 text-cyan-400" />
              {counts.video} Videos
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5">
              <ImageIcon className="h-3.5 w-3.5 text-indigo-400" />
              {counts.image} Images
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-purple-400" />
              {counts.document} PDFs
            </span>
          </div>
        </div>

        {/* Upload Studio Card */}
        <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl shadow-black/30 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Dropzone */}
            <div className="lg:col-span-7">
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                  handleChooseFile(e.dataTransfer?.files?.[0])
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    fileInputRef.current?.click()
                  }
                }}
                className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
                  isDragging
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : selectedFile
                      ? 'border-indigo-500/60 bg-indigo-500/5'
                      : 'border-slate-700/80 bg-slate-950/60 hover:border-indigo-500/50 hover:bg-slate-950'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*,image/*,application/pdf,.mp4,.mov,.webm,.mkv,.jpg,.jpeg,.png,.webp,.avif,.pdf"
                  onChange={(e) => handleChooseFile(e.target.files?.[0])}
                  className="hidden"
                />

                <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mb-3">
                  <UploadCloud className="h-6 w-6" />
                </div>

                {selectedFile ? (
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white truncate max-w-md mx-auto">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      {' — '}
                      {selectedKind === 'video'
                        ? 'Video (will encode 360p/720p HLS + MP4 + WebP poster)'
                        : selectedKind === 'image'
                          ? 'Image (will convert cleanly to WebP)'
                          : 'PDF Document'}
                    </p>
                    <p className="text-[11px] text-indigo-400 pt-1">
                      Click to choose a different file
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-white">
                      Drop video, image, or PDF here — or click to browse
                    </p>
                    <p className="text-xs text-slate-400">
                      Supports MP4, MOV, WebM, JPG, PNG, WebP, AVIF, and PDF up to 512 MB
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Naming & Action Panel */}
            <div className="lg:col-span-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Media Name (Slug)
                </label>
                <input
                  type="text"
                  value={customSlug}
                  onChange={(e) => setCustomSlug(e.target.value)}
                  placeholder="e.g. house, annual-day-2026, science-lab"
                  disabled={uploadPhase === 'uploading' || uploadPhase === 'processing'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition-colors disabled:opacity-50"
                />
                <p className="text-[11px] text-slate-400 mt-1.5 font-mono truncate">
                  Target URL:{' '}
                  <span className="text-cyan-300">
                    {getPreviewTargetUrl(selectedKind || 'video', sanitizeSlug(customSlug))}
                  </span>
                </p>
              </div>

              {uploadError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}

              {(uploadPhase === 'uploading' || uploadPhase === 'processing') && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-200 flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                      {uploadPhase === 'uploading'
                        ? 'Uploading to DLF Media Server...'
                        : 'Optimizing media for streaming...'}
                    </span>
                    <span className="text-cyan-300 font-mono">
                      {uploadPhase === 'uploading' ? `${uploadPercent}%` : 'Processing'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-200 ${
                        uploadPhase === 'processing' ? 'animate-pulse w-full' : ''
                      }`}
                      style={uploadPhase === 'uploading' ? { width: `${uploadPercent}%` } : undefined}
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={!selectedFile || uploadPhase === 'uploading' || uploadPhase === 'processing'}
                onClick={startUpload}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-950/50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <UploadCloud className="h-4 w-4" />
                Upload & Generate URL
              </button>
            </div>
          </div>

          {/* Newly Uploaded Result Banner */}
          {lastUploaded && (
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
                  <Check className="h-4 w-4" />
                  Uploaded & Optimized ({lastUploaded.sizeMB} MB)
                </div>
                <p className="text-sm font-mono text-white truncate">
                  {lastUploaded.url}
                </p>
                <p className="text-xs text-slate-300">
                  Name: <span className="font-semibold text-white">{lastUploaded.slug}</span> — copy the URL below or tell an agent to use this media name.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopy(lastUploaded.url, 'last-url')}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-emerald-400 text-xs font-semibold text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  {copiedKey === 'last-url' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === 'last-url' ? 'Copied URL' : 'Copy URL'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `Use ${lastUploaded.type} "${lastUploaded.slug}" from ${lastUploaded.url}`,
                      'last-prompt'
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  {copiedKey === 'last-prompt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === 'last-prompt' ? 'Copied Note' : 'Copy Agent Note'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Library Controls & Grid */}
        <section className="space-y-4">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, slug, or /media path..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              <CustomSelect
                value={typeFilter}
                onChange={setTypeFilter}
                options={TYPE_OPTIONS}
                className="w-48"
              />
              <CustomSelect
                value={sortBy}
                onChange={setSortBy}
                options={SORT_OPTIONS}
                className="w-44"
              />
              <button
                type="button"
                onClick={fetchMediaList}
                disabled={isLoadingList}
                title="Refresh media list"
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${isLoadingList ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {listError && (
            <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{listError}</span>
            </div>
          )}

          {isLoadingList ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-video bg-slate-800/80" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-4 w-2/3 bg-slate-800 rounded" />
                    <div className="h-3 w-full bg-slate-800/70 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center space-y-2">
              <FolderOpen className="h-8 w-8 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-white">No matching media files found</p>
              <p className="text-xs text-slate-400">
                Try clearing your search filter or upload a new file above.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredItems.map((item) => {
                const isCopied = copiedKey === item.id
                const isConfirming = confirmDeleteId === item.id
                const isDeleting = deletingId === item.id
                const thumbSrc =
                  item.type === 'video' ? item.posterUrl : item.type === 'image' ? item.url : null

                return (
                  <article
                    key={item.id}
                    className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl overflow-hidden flex flex-col transition-colors"
                  >
                    <div className="relative aspect-video bg-slate-950 border-b border-slate-800/80 flex items-center justify-center overflow-hidden">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt={item.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-slate-400">
                          <FileText className="h-8 w-8 text-purple-400" />
                          <span className="text-[11px] font-medium uppercase tracking-wider">
                            PDF Document
                          </span>
                        </div>
                      )}

                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-950/85 border border-slate-700/70 text-[10px] font-semibold uppercase tracking-wider text-slate-200">
                        {item.type}
                      </span>
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-slate-950/85 border border-slate-700/70 text-[10px] font-mono text-slate-300">
                        {item.sizeMB} MB
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-white truncate" title={item.name}>
                          {item.name}
                        </h3>
                        <p
                          className="text-[11px] font-mono text-slate-400 truncate mt-0.5"
                          title={item.url}
                        >
                          {item.url}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(item.url, item.id)}
                          className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy URL
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          title="Preview asset"
                          className="p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/60 text-slate-300 hover:text-white transition-colors cursor-pointer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {isConfirming ? (
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteItem(item)}
                            className="px-2.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            title="Delete asset"
                            className="p-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-red-500/50 text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* Preview Dialog */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-white truncate">{previewItem.name}</h4>
                <p className="text-xs font-mono text-slate-400 truncate">{previewItem.url}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 bg-slate-950 flex items-center justify-center max-h-[70vh] overflow-auto">
              {previewItem.type === 'video' ? (
                <SmartVideo
                  src={previewItem.hlsUrl || previewItem.url}
                  poster={previewItem.posterUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[60vh] rounded-xl bg-black"
                />
              ) : previewItem.type === 'image' ? (
                <img
                  src={previewItem.url}
                  alt={previewItem.name}
                  className="max-h-[60vh] w-auto rounded-xl object-contain"
                />
              ) : (
                <div className="py-12 text-center space-y-4">
                  <FileText className="h-12 w-12 text-purple-400 mx-auto" />
                  <p className="text-sm text-slate-300">PDF Document ready to open</p>
                  <a
                    href={previewItem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open PDF in New Tab
                  </a>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-800 flex items-center justify-between gap-3 bg-slate-900">
              <span className="text-xs text-slate-400">{previewItem.sizeMB} MB</span>
              <button
                type="button"
                onClick={() => handleCopy(previewItem.url, 'preview-copy')}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'preview-copy' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'preview-copy' ? 'Copied URL' : 'Copy URL'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
