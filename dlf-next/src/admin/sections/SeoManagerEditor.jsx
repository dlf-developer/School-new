'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Search,
  Globe,
  RotateCcw,
  Save,
  FileCode2,
  Bot,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Edit3,
  Copy,
  Check,
  X,
} from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'
import ImageUrlPicker from '../components/ImageUrlPicker'
import AdminModal from '../components/AdminModal'
import { useFeedback } from '../context/FeedbackContext'
import { useSiteData } from '../../hooks/useSiteData'

const SITE_ORIGIN = {
  dlfgroup: 'https://dlfoundation.co.in',
  dlps: 'https://www.dlps.co.in',
  dlws: 'https://www.dlws.edu.in',
}

const SITE_TO_MEDIA_SCOPE = {
  dlfgroup: 'master',
  dlps: 'dlf-sahibabad',
  dlws: 'dlf-greater-noida',
}

export default function SeoManagerEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const { setSectionDirty } = useSiteData()

  const userScope = currentUser?.schoolScope || 'all'
  const isSuper = currentUser?.role === 'superadmin' || userScope === 'all'

  const siteOptions = useMemo(
    () => [
      ...(isSuper || userScope === 'master'
        ? [{ value: 'dlfgroup', label: 'Master Group (dlfoundation.co.in)' }]
        : []),
      ...(isSuper || userScope === 'dlf-sahibabad'
        ? [{ value: 'dlps', label: 'DLF Public School (www.dlps.co.in)' }]
        : []),
      ...(isSuper || userScope === 'dlf-greater-noida'
        ? [{ value: 'dlws', label: 'DLF World School (www.dlws.edu.in)' }]
        : []),
    ],
    [isSuper, userScope]
  )

  const [siteKey, setSiteKey] = useState(siteOptions[0]?.value || 'dlfgroup')
  const [activeTab, setActiveTab] = useState('overrides')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [copiedAsset, setCopiedAsset] = useState('')
  const [pages, setPages] = useState([])
  const [overrides, setOverrides] = useState([])
  const [assets, setAssets] = useState({
    sitemapXml: '',
    sitemapUrlCount: 0,
    robotsTxt: '',
    llmsTxt: '',
  })

  // Edit SEO modal state
  const [editingPage, setEditingPage] = useState(null)
  const [draft, setDraft] = useState({
    metaTitle: '',
    metaDescription: '',
    metaKeywords: '',
    ogImage: '',
    noIndex: false,
  })
  const [baselineDraft, setBaselineDraft] = useState('')

  const loadSiteSeo = useCallback(async (targetSite) => {
    try {
      setIsLoading(true)
      setLoadError('')
      const res = await fetch(`/api/admin/seo-overrides?siteKey=${targetSite}`, {
        cache: 'no-store',
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Failed to load SEO configuration.')
      setPages(json.pages || [])
      setOverrides(json.overrides || [])
      setAssets(
        json.assets || { sitemapXml: '', sitemapUrlCount: 0, robotsTxt: '', llmsTxt: '' }
      )
    } catch (err) {
      setLoadError(err.message || 'Failed to load SEO configuration.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSiteSeo(siteKey)
  }, [siteKey, loadSiteSeo])

  const overrideMap = useMemo(() => {
    const m = new Map()
    overrides.forEach((o) => m.set(o.path, o))
    return m
  }, [overrides])

  const isModalDirty = useMemo(() => {
    if (!editingPage) return false
    return JSON.stringify(draft) !== baselineDraft
  }, [editingPage, draft, baselineDraft])

  useEffect(() => {
    setSectionDirty('seoManager', Boolean(editingPage) && isModalDirty)
    return () => setSectionDirty('seoManager', false)
  }, [editingPage, isModalDirty, setSectionDirty])

  const openEditModal = (page) => {
    const ov = overrideMap.get(page.path)
    const nextDraft = {
      metaTitle: ov?.metaTitle || '',
      metaDescription: ov?.metaDescription || '',
      metaKeywords: ov?.metaKeywords || '',
      ogImage: ov?.ogImage || '',
      noIndex: Boolean(ov?.noIndex),
    }
    setEditingPage(page)
    setDraft(nextDraft)
    setBaselineDraft(JSON.stringify(nextDraft))
  }

  const closeModal = () => {
    setEditingPage(null)
    setBaselineDraft('')
  }

  const handleSaveOverride = async () => {
    if (!editingPage) return
    try {
      setIsSaving(true)
      const res = await fetch('/api/admin/seo-overrides', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteKey,
          path: editingPage.path,
          ...draft,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Failed to save SEO override.')
      setOverrides((prev) => {
        const idx = prev.findIndex((o) => o.path === editingPage.path)
        if (idx === -1) return [...prev, json.override]
        return prev.map((o, i) => (i === idx ? json.override : o))
      })
      toast.success(`Saved SEO override for ${editingPage.path}.`)
      closeModal()
    } catch (err) {
      toast.error(err.message || 'Failed to save SEO override.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleResetToBaseline = async (pagePath) => {
    const ok = await confirm({
      title: 'Reset to Baseline Schema?',
      message: `Remove the MongoDB SEO override for "${pagePath}" and revert to bundled schema.json defaults?`,
      confirmLabel: 'Reset to Baseline',
      cancelLabel: 'Cancel',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      const res = await fetch(
        `/api/admin/seo-overrides?siteKey=${siteKey}&path=${encodeURIComponent(pagePath)}`,
        { method: 'DELETE' }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Failed to reset override.')
      setOverrides((prev) => prev.filter((o) => o.path !== pagePath))
      if (editingPage?.path === pagePath) closeModal()
      toast.success(`Reverted ${pagePath} to baseline SEO schema.`)
    } catch (err) {
      toast.error(err.message || 'Failed to reset override.')
    } finally {
      setIsSaving(false)
    }
  }

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text || '')
    setCopiedAsset(key)
    setTimeout(() => setCopiedAsset(''), 2000)
  }

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return pages.filter((p) => {
      const ov = overrideMap.get(p.path)
      if (statusFilter === 'overridden' && !ov) return false
      if (statusFilter === 'baseline' && ov) return false
      if (statusFilter === 'noindex' && !ov?.noIndex) return false
      if (!q) return true
      return (
        p.path.toLowerCase().includes(q) ||
        (p.title || '').toLowerCase().includes(q) ||
        (ov?.metaTitle || '').toLowerCase().includes(q)
      )
    })
  }, [pages, overrideMap, searchQuery, statusFilter])

  const effectiveTitle =
    draft.metaTitle.trim() || editingPage?.title || 'Page Title'
  const effectiveDesc =
    draft.metaDescription.trim() ||
    editingPage?.description ||
    'Meta description from bundled schema.json.'

  const tabs = [
    { id: 'overrides', label: `Pages (${pages.length})`, icon: Search },
    { id: 'sitemap', label: `sitemap.xml (${assets.sitemapUrlCount})`, icon: FileCode2 },
    { id: 'robots', label: 'robots.txt', icon: Bot },
    { id: 'llms', label: 'llms.txt', icon: FileText },
  ]

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-200 gap-4">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Globe className="h-5 w-5 text-brand-greenDeep" />
            SEO Manager
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Browse every indexed route from <code>src/seo/*</code> and click Edit SEO to layer MongoDB overrides safely.
          </p>
        </div>

        <div className="flex items-center gap-3 min-w-[290px]">
          <span className="text-xs text-brand-muted font-semibold uppercase tracking-wider shrink-0">
            Domain:
          </span>
          <CustomSelect
            className="flex-1"
            value={siteKey}
            disabled={siteOptions.length <= 1}
            onChange={(val) => setSiteKey(val)}
            options={siteOptions}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-brand-greenDeep text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-brand-muted hover:text-brand-charcoal hover:bg-brand-bg'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {loadError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {isLoading ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-10 flex items-center justify-center gap-2 text-xs text-brand-muted">
          <Loader2 className="h-4 w-4 animate-spin text-brand-greenDeep" />
          Loading SEO configuration...
        </div>
      ) : activeTab === 'overrides' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative sm:col-span-2">
              <Search className="h-3.5 w-3.5 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search route path or page title..."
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
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: `All Pages (${pages.length})` },
                { value: 'overridden', label: `Overridden (${overrides.length})` },
                { value: 'baseline', label: `Baseline Only (${Math.max(0, pages.length - overrides.length)})` },
                { value: 'noindex', label: `Noindex (${overrides.filter((o) => o.noIndex).length})` },
              ]}
            />
          </div>

          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-2xl overflow-hidden">
            {filteredPages.length === 0 ? (
              <p className="text-xs text-brand-muted text-center py-10">
                No routes match your search filter.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 bg-brand-bg/50 text-[10px] uppercase tracking-wider text-brand-muted">
                      <th className="py-3 px-4">Route Path</th>
                      <th className="py-3 px-4">Effective Title</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredPages.map((p) => {
                      const ov = overrideMap.get(p.path)
                      const titleText = ov?.metaTitle?.trim() || p.title || '(Site Default)'
                      return (
                        <tr key={p.path} className="hover:bg-brand-bg/40 transition-colors">
                          <td className="py-3 px-4 font-mono text-[11px] text-brand-greenDeep whitespace-nowrap font-semibold">
                            {p.path}
                          </td>
                          <td className="py-3 px-4 text-brand-charcoal max-w-md truncate">
                            {titleText}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              {ov ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold uppercase">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Override
                                </span>
                              ) : (
                                <span className="inline-flex px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200 text-brand-muted text-[10px] font-semibold uppercase">
                                  Baseline
                                </span>
                              )}
                              {ov?.noIndex && (
                                <span className="inline-flex px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase">
                                  Noindex
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(p)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/40 hover:bg-brand-greenDeep/5 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Edit SEO
                              </button>
                              {ov && (
                                <button
                                  type="button"
                                  onClick={() => handleResetToBaseline(p.path)}
                                  className="p-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 cursor-pointer"
                                  title="Reset override to baseline"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-2xl p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-brand-greenDeep">
              Read-Only Preview: src/seo/{siteKey}/
              {activeTab === 'sitemap' ? 'sitemap.xml' : activeTab === 'robots' ? 'robots.txt' : 'llms.txt'}
            </h3>
            <div className="flex items-center gap-2">
              {activeTab === 'sitemap' && (
                <span className="text-xs font-semibold text-brand-charcoal bg-brand-bg border border-gray-200 px-3 py-1 rounded-full">
                  {assets.sitemapUrlCount} URLs
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  copyText(
                    activeTab === 'sitemap'
                      ? assets.sitemapXml
                      : activeTab === 'robots'
                      ? assets.robotsTxt
                      : assets.llmsTxt,
                    activeTab
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
              >
                {copiedAsset === activeTab ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedAsset === activeTab ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
          <pre className="w-full max-h-[540px] overflow-auto rounded-xl bg-brand-bg border border-gray-200 p-4 text-[11px] font-mono text-brand-charcoal whitespace-pre-wrap break-words">
            {activeTab === 'sitemap'
              ? assets.sitemapXml || 'sitemap.xml not found.'
              : activeTab === 'robots'
              ? assets.robotsTxt || 'robots.txt not found.'
              : assets.llmsTxt || 'llms.txt not found.'}
          </pre>
        </div>
      )}

      {/* Edit SEO Override Modal */}
      <AdminModal
        isOpen={Boolean(editingPage)}
        onClose={closeModal}
        isDirty={isModalDirty}
        title={editingPage ? `Edit SEO — ${editingPage.path}` : 'Edit SEO'}
        subtitle={`Layer optional MongoDB meta tags over read-only src/seo/${siteKey}/schema.json`}
        size="xl"
        footer={
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <div>
              {editingPage && overrideMap.has(editingPage.path) && (
                <button
                  type="button"
                  onClick={() => handleResetToBaseline(editingPage.path)}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-white text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset to Baseline
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeModal}
                disabled={isSaving}
                className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveOverride}
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer disabled:opacity-55"
              >
                <Save className="h-3.5 w-3.5 text-brand-goldlight" />
                {isSaving ? 'Saving...' : 'Save SEO Override'}
              </button>
            </div>
          </div>
        }
      >
        {editingPage && (
          <div className="space-y-4">
            <div className="rounded-xl bg-brand-bg/70 border border-gray-200 p-4 space-y-1.5 text-xs">
              <p className="font-bold text-brand-charcoal uppercase tracking-wider text-[10px]">
                Read-Only Baseline (schema.json)
              </p>
              <p className="text-brand-charcoal">
                <strong>Title:</strong> {editingPage.title || '(Uses site default)'}
              </p>
              <p className="text-brand-muted leading-relaxed">
                <strong>Description:</strong> {editingPage.description || '(Uses site default)'}
              </p>
            </div>

            <div className="space-y-1">
              <FieldEditor
                label="Override Meta Title (leave blank for baseline)"
                value={draft.metaTitle}
                onChange={(v) => setDraft((p) => ({ ...p, metaTitle: v }))}
                placeholder={editingPage.title || 'Custom title tag...'}
              />
              <p className={`text-[11px] font-medium ${effectiveTitle.length > 65 ? 'text-amber-700' : 'text-brand-muted'}`}>
                {effectiveTitle.length} / 60–65 recommended characters
              </p>
            </div>

            <div className="space-y-1">
              <FieldEditor
                label="Override Meta Description (leave blank for baseline)"
                type="textarea"
                rows={3}
                value={draft.metaDescription}
                onChange={(v) => setDraft((p) => ({ ...p, metaDescription: v }))}
                placeholder={editingPage.description || 'Custom meta description...'}
              />
              <p className={`text-[11px] font-medium ${effectiveDesc.length > 160 ? 'text-amber-700' : 'text-brand-muted'}`}>
                {effectiveDesc.length} / 155–160 recommended characters
              </p>
            </div>

            <FieldEditor
              label="Meta Keywords (optional, comma-separated)"
              value={draft.metaKeywords}
              onChange={(v) => setDraft((p) => ({ ...p, metaKeywords: v }))}
            />

            <ImageUrlPicker
              label="Custom Open Graph (OG) Share Image"
              value={draft.ogImage}
              onChange={(v) => setDraft((p) => ({ ...p, ogImage: v }))}
              scope={SITE_TO_MEDIA_SCOPE[siteKey]}
            />

            <div className="flex items-center gap-3 pt-1">
              <input
                type="checkbox"
                id="seo-noindex-modal"
                checked={draft.noIndex}
                onChange={(e) => setDraft((p) => ({ ...p, noIndex: e.target.checked }))}
                className="h-4 w-4 accent-brand-greenDeep rounded"
              />
              <label htmlFor="seo-noindex-modal" className="text-xs font-semibold text-brand-charcoal">
                Discourage search indexing (<code>noindex, nofollow</code>)
              </label>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-brand-muted">
                Live Search Snippet Preview
              </p>
              <p className="text-xs text-emerald-800 truncate">
                {SITE_ORIGIN[siteKey]}
                {editingPage.path}
              </p>
              <p className="text-base font-medium text-[#1a0dab] leading-snug line-clamp-1">
                {effectiveTitle}
              </p>
              <p className="text-xs text-[#4d5156] leading-relaxed line-clamp-2">
                {effectiveDesc}
              </p>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  )
}
