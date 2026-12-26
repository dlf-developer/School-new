'use client'

import React, { useState, useEffect } from 'react'
import { Newspaper, BarChart3, Tag } from 'lucide-react'
import { useSiteData } from '../../hooks/useSiteData'
import FieldEditor from '../components/FieldEditor'
import CardRepeater from '../components/CardRepeater'
import CustomSelect from '../components/CustomSelect'
import ImageUrlPicker from '../components/ImageUrlPicker'
import SaveBar from '../components/SaveBar'
import AdminModal from '../components/AdminModal'
import SectionSummaryCard from '../components/SectionSummaryCard'
import { useFeedback } from '../context/FeedbackContext'
import { isSafeUrl } from '../../lib/url-validation'
import {
  newsStats as defaultBranchStats,
  newsCategories as defaultBranchCategories,
  newsArticles as defaultBranchArticles,
} from '../../data/schools/dlps/newsData'

const STAT_ICON_OPTIONS = [
  { value: 'award', label: 'Award Ribbon' },
  { value: 'trophy', label: 'Trophy' },
  { value: 'newspaper', label: 'Newspaper' },
]

function inferStatIcon(icon) {
  if (typeof icon === 'string' && icon) return icon
  const name = icon?.displayName || icon?.name || ''
  if (/trophy/i.test(name)) return 'trophy'
  if (/newspaper/i.test(name)) return 'newspaper'
  return 'award'
}

function hydrateBranchNews(raw) {
  const source = raw || {}
  return {
    showFullContent: Boolean(source.showFullContent),
    stats: (Array.isArray(source.stats) && source.stats.length > 0
      ? source.stats
      : defaultBranchStats
    ).map((st, idx) => ({
      id: st?.id || `bn-stat-${idx}`,
      value: st?.value || '',
      label: st?.label || '',
      iconName: inferStatIcon(st?.iconName || st?.icon),
    })),
    categories: (Array.isArray(source.categories) && source.categories.length > 0
      ? source.categories
      : defaultBranchCategories
    ).map((c, idx) => ({
      id: c?.id || `cat-${idx}`,
      label: c?.label || '',
    })),
    articles: (Array.isArray(source.articles) && source.articles.length > 0
      ? source.articles
      : defaultBranchArticles
    ).map((a, idx) => ({
      id: a?.id || `bn-art-${idx}`,
      title: a?.title || '',
      source: a?.source || '',
      sourceBadge: a?.sourceBadge || '',
      date: a?.date || '',
      category: a?.category || 'rankings',
      image: a?.image || '',
      excerpt: a?.excerpt || '',
      fullText: a?.fullText || '',
      tagsText: Array.isArray(a?.tags) ? a.tags.join(', ') : a?.tagsText || '',
      externalLink: a?.externalLink || '',
    })),
  }
}

export default function NewsEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const {
    global,
    schools,
    saveGlobal,
    resetGlobal,
    saveSchoolFull,
    setSectionDirty,
    lastSavedMap,
  } = useSiteData()

  const isMasterOnly =
    currentUser?.role !== 'superadmin' && currentUser?.schoolScope === 'master'
  const isDlpsOnly =
    currentUser?.role !== 'superadmin' && currentUser?.schoolScope === 'dlf-sahibabad'

  const scopeOptions = [
    ...(!isDlpsOnly ? [{ value: 'master', label: 'Master Group (DLF in the News)' }] : []),
    ...(!isMasterOnly ? [{ value: 'dlf-sahibabad', label: 'DLPS Sahibabad (Branch Press Room)' }] : []),
  ]

  const [selectedScope, setSelectedScope] = useState(
    scopeOptions[0]?.value || 'master'
  )

  const [newsData, setNewsData] = useState(
    global.news || {
      sectionLabel: 'Press Room',
      sectionTitle: 'DLF in the News',
      sectionSubtitle: 'Media coverage, national rankings, and institutional recognitions.',
      articles: [],
    }
  )
  const [branchNews, setBranchNews] = useState(() =>
    hydrateBranchNews(schools?.['dlf-sahibabad']?.branchNews)
  )
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(null)
  const [isMasterHeaderOpen, setIsMasterHeaderOpen] = useState(false)
  const [masterHeaderDraft, setMasterHeaderDraft] = useState(null)
  const [isBranchConfigOpen, setIsBranchConfigOpen] = useState(false)
  const [branchShowDraft, setBranchShowDraft] = useState(false)

  useEffect(() => {
    if (!isDirty) {
      if (selectedScope === 'master' && global.news) {
        setNewsData(global.news)
        setLastSavedAt(lastSavedMap?.['global:news'] || null)
      } else if (selectedScope === 'dlf-sahibabad' && schools?.['dlf-sahibabad']) {
        setBranchNews(hydrateBranchNews(schools['dlf-sahibabad'].branchNews))
        setLastSavedAt(lastSavedMap?.['school:dlf-sahibabad'] || null)
      }
    }
  }, [selectedScope, global.news, schools, isDirty, lastSavedMap])

  useEffect(() => {
    setSectionDirty('news', isDirty)
    return () => setSectionDirty('news', false)
  }, [isDirty, setSectionDirty])

  const markDirty = () => {
    setIsDirty(true)
    setSaveError('')
  }

  const handleFieldChange = (key, value) => {
    setNewsData((prev) => ({ ...prev, [key]: value }))
    markDirty()
  }

  const handleUpdateArticles = (updatedArticles) => {
    setNewsData((prev) => ({ ...prev, articles: updatedArticles }))
    markDirty()
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      setSaveError('')

      if (selectedScope === 'master') {
        const res = await saveGlobal('news', newsData)
        if (res?.data !== undefined) setNewsData(res.data)
        setLastSavedAt(res?.savedAt || new Date())
        setIsDirty(false)
        toast.success('Master News & Press saved.')
        return
      }

      // DLPS Branch News validation
      for (const art of branchNews.articles) {
        const link = String(art.externalLink || '').trim()
        if (link && !isSafeUrl(link, { allowRelative: false })) {
          throw new Error(`Invalid external URL in article "${art.title || 'Untitled'}". Use http:// or https://.`)
        }
      }

      const dlps = schools['dlf-sahibabad']
      if (!dlps) throw new Error('DLPS branch document not loaded.')

      const normalized = {
        showFullContent: Boolean(branchNews.showFullContent),
        stats: branchNews.stats.map((s) => ({
          id: s.id,
          value: s.value,
          label: s.label,
          iconName: s.iconName || 'award',
        })),
        categories: branchNews.categories.map((c) => ({
          id: String(c.id || '').trim() || 'general',
          label: c.label,
        })),
        articles: branchNews.articles.map((a) => ({
          id: a.id,
          title: a.title,
          source: a.source,
          sourceBadge: a.sourceBadge,
          date: a.date,
          category: a.category || 'rankings',
          image: a.image,
          excerpt: a.excerpt,
          fullText: a.fullText,
          tags: String(a.tagsText || '')
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          externalLink: a.externalLink,
        })),
      }

      const res = await saveSchoolFull('dlf-sahibabad', { ...dlps, branchNews: normalized })
      setBranchNews(hydrateBranchNews(res?.data?.branchNews || normalized))
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('DLPS branch press room saved.')
    } catch (err) {
      setSaveError(err.message || 'Failed to save News & Press.')
      toast.error(err.message || 'Failed to save News & Press.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: selectedScope === 'master' ? 'Reset Master News & Press?' : 'Reset DLPS Branch News?',
      message: 'Restore default press room content and overwrite current saved data?',
      confirmLabel: 'Reset Defaults',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      setSaveError('')
      if (selectedScope === 'master') {
        const res = await resetGlobal('news')
        if (res?.data !== undefined) setNewsData(res.data)
        setLastSavedAt(res?.savedAt || new Date())
      } else {
        const dlps = schools['dlf-sahibabad']
        if (!dlps) throw new Error('DLPS branch document not loaded.')
        const defaults = hydrateBranchNews(null)
        const payload = {
          ...dlps,
          branchNews: {
            showFullContent: false,
            stats: defaults.stats.map(({ id, value, label, iconName }) => ({ id, value, label, iconName })),
            categories: defaults.categories,
            articles: defaults.articles.map((a) => ({
              ...a,
              tags: String(a.tagsText || '').split(',').map((t) => t.trim()).filter(Boolean),
            })),
          },
        }
        const res = await saveSchoolFull('dlf-sahibabad', payload)
        setBranchNews(hydrateBranchNews(res?.data?.branchNews))
        setLastSavedAt(res?.savedAt || new Date())
      }
      setIsDirty(false)
      toast.success('News & Press reset to defaults.')
    } catch (err) {
      setSaveError(err.message || 'Failed to reset News & Press.')
      toast.error(err.message || 'Failed to reset News & Press.')
    } finally {
      setIsSaving(false)
    }
  }

  const branchCategorySelectOptions = branchNews.categories.map((c) => ({
    value: c.id,
    label: c.label || c.id,
  }))

  return (
    <div className="space-y-6 pb-28">
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-200 gap-4">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Newspaper className="h-5 w-5 text-brand-greenDeep" />
            News &amp; Press Room Editor
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Manage Master Group media coverage and DLPS Sahibabad branch press room articles.
          </p>
        </div>

        <div className="flex items-center gap-3 min-w-[290px]">
          <span className="text-xs text-brand-muted font-semibold uppercase tracking-wider shrink-0">
            Scope:
          </span>
          <CustomSelect
            className="flex-1"
            value={selectedScope}
            disabled={scopeOptions.length <= 1}
            onChange={async (val) => {
              if (val === selectedScope) return
              if (isDirty) {
                const ok = await confirm({
                  title: 'Switch Scope?',
                  message: 'Discard unsaved edits before switching press room scope?',
                  confirmLabel: 'Discard & Switch',
                  cancelLabel: 'Keep Editing',
                  tone: 'danger',
                })
                if (!ok) return
              }
              setIsDirty(false)
              setSaveError('')
              setSelectedScope(val)
            }}
            options={scopeOptions}
          />
        </div>
      </div>

      {selectedScope === 'master' ? (
        <>
          <SectionSummaryCard
            title="Section Header"
            subtitle="Heading, eyebrow label, and intro displayed on the Master News page."
            icon={Newspaper}
            actionLabel="Edit Header"
            onEdit={() => {
              setMasterHeaderDraft({
                sectionLabel: newsData.sectionLabel || '',
                sectionTitle: newsData.sectionTitle || '',
                sectionSubtitle: newsData.sectionSubtitle || '',
              })
              setIsMasterHeaderOpen(true)
            }}
            fields={[
              { label: 'Section Label', value: newsData.sectionLabel },
              { label: 'Section Title', value: newsData.sectionTitle },
              { label: 'Subtitle', value: newsData.sectionSubtitle, full: true },
            ]}
          />

          <AdminModal
            isOpen={isMasterHeaderOpen && masterHeaderDraft !== null}
            onClose={() => setIsMasterHeaderOpen(false)}
            isDirty={
              Boolean(masterHeaderDraft) &&
              (masterHeaderDraft.sectionLabel !== (newsData.sectionLabel || '') ||
                masterHeaderDraft.sectionTitle !== (newsData.sectionTitle || '') ||
                masterHeaderDraft.sectionSubtitle !== (newsData.sectionSubtitle || ''))
            }
            title="Edit Master News Section Header"
            size="md"
            footer={
              <>
                <button
                  type="button"
                  onClick={() => setIsMasterHeaderOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewsData((prev) => ({ ...prev, ...masterHeaderDraft }))
                    markDirty()
                    setIsMasterHeaderOpen(false)
                  }}
                  className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
                >
                  Apply Changes
                </button>
              </>
            }
          >
            {masterHeaderDraft && (
              <div className="space-y-4">
                <FieldEditor
                  label="Section Label"
                  value={masterHeaderDraft.sectionLabel}
                  onChange={(val) => setMasterHeaderDraft((p) => ({ ...p, sectionLabel: val }))}
                />
                <FieldEditor
                  label="Section Title"
                  value={masterHeaderDraft.sectionTitle}
                  onChange={(val) => setMasterHeaderDraft((p) => ({ ...p, sectionTitle: val }))}
                />
                <FieldEditor
                  label="Section Subtitle"
                  type="textarea"
                  rows={3}
                  value={masterHeaderDraft.sectionSubtitle}
                  onChange={(val) => setMasterHeaderDraft((p) => ({ ...p, sectionSubtitle: val }))}
                />
              </div>
            )}
          </AdminModal>

          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-6">
            <h3 className="text-sm font-semibold text-brand-greenDeep uppercase tracking-wider">
              News Articles &amp; Press Highlights
            </h3>
            <CardRepeater
              items={newsData.articles || []}
              onUpdate={handleUpdateArticles}
              itemName="News Article"
              newItemTemplate={{
                source: 'Media Outlet Name',
                title: 'Article Title Here',
                desc: 'Short summary or description of the media coverage.',
              }}
              renderItemForm={(article, _index, updateField) => (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FieldEditor
                      label="Media Source / Label"
                      value={article.source}
                      onChange={(val) => updateField('source', val)}
                      placeholder="e.g. Times of India, EducationWorld"
                    />
                    <FieldEditor
                      label="Article Title"
                      value={article.title}
                      onChange={(val) => updateField('title', val)}
                      placeholder="e.g. Ranked #1 Co-Ed School"
                    />
                  </div>
                  <FieldEditor
                    label="Article Summary / Description"
                    value={article.desc}
                    onChange={(val) => updateField('desc', val)}
                    type="textarea"
                    placeholder="Enter article synopsis..."
                  />
                </div>
              )}
            />
          </div>
        </>
      ) : (
        <>
          <SectionSummaryCard
            title="DLPS Press Room Visibility"
            subtitle="Toggle whether the full branch press room is public or shows the Under Progress notice."
            icon={Newspaper}
            badge={branchNews.showFullContent ? 'Published' : 'Under Progress'}
            badgeTone={branchNews.showFullContent ? 'success' : 'warning'}
            actionLabel="Edit Visibility"
            onEdit={() => {
              setBranchShowDraft(Boolean(branchNews.showFullContent))
              setIsBranchConfigOpen(true)
            }}
          />

          <AdminModal
            isOpen={isBranchConfigOpen}
            onClose={() => setIsBranchConfigOpen(false)}
            isDirty={branchShowDraft !== Boolean(branchNews.showFullContent)}
            title="Edit DLPS Press Room Visibility"
            size="sm"
            footer={
              <>
                <button
                  type="button"
                  onClick={() => setIsBranchConfigOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBranchNews((prev) => ({ ...prev, showFullContent: branchShowDraft }))
                    markDirty()
                    setIsBranchConfigOpen(false)
                  }}
                  className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
                >
                  Apply Changes
                </button>
              </>
            }
          >
            <div className="flex items-center gap-3 py-2">
              <input
                type="checkbox"
                id="branch-news-modal-visible"
                checked={branchShowDraft}
                onChange={(e) => setBranchShowDraft(e.target.checked)}
                className="h-4 w-4 accent-brand-greenDeep rounded"
              />
              <label
                htmlFor="branch-news-modal-visible"
                className="text-xs font-semibold text-brand-charcoal"
              >
                Publish Full DLPS News &amp; Media Page
              </label>
            </div>
          </AdminModal>

          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand-greenDeep uppercase tracking-wider border-b border-gray-100 pb-2">
              <BarChart3 className="h-4 w-4" />
              Press Room Stats Banner
            </div>
            <CardRepeater
              items={branchNews.stats}
              onUpdate={(updated) => {
                setBranchNews((prev) => ({ ...prev, stats: updated }))
                markDirty()
              }}
              title="Highlight Stats"
              itemName="Stat"
              getItemSummary={(s) => `${s.value || ''} — ${s.label || ''}`}
              newItemTemplate={{ value: '', label: '', iconName: 'award' }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FieldEditor
                    label="Value"
                    value={item.value}
                    onChange={(v) => updateField('value', v)}
                    placeholder="e.g. #1 Ranked"
                  />
                  <FieldEditor
                    label="Label"
                    value={item.label}
                    onChange={(v) => updateField('label', v)}
                  />
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-brand-charcoal">Icon</label>
                    <CustomSelect
                      value={item.iconName || 'award'}
                      onChange={(v) => updateField('iconName', v)}
                      options={STAT_ICON_OPTIONS}
                    />
                  </div>
                </div>
              )}
            />
          </div>

          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand-greenDeep uppercase tracking-wider border-b border-gray-100 pb-2">
              <Tag className="h-4 w-4" />
              Filter Categories
            </div>
            <CardRepeater
              items={branchNews.categories}
              onUpdate={(updated) => {
                setBranchNews((prev) => ({ ...prev, categories: updated }))
                markDirty()
              }}
              title="Categories"
              itemName="Category"
              getItemSummary={(c) => `${c.label || ''} (${c.id || ''})`}
              newItemTemplate={{ id: 'general', label: 'General Coverage' }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FieldEditor
                    label="Category Key (slug)"
                    value={item.id}
                    onChange={(v) => updateField('id', v)}
                  />
                  <FieldEditor
                    label="Display Label"
                    value={item.label}
                    onChange={(v) => updateField('label', v)}
                  />
                </div>
              )}
            />
          </div>

          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
            <h3 className="text-sm font-semibold text-brand-greenDeep uppercase tracking-wider border-b border-gray-100 pb-2">
              Branch Press Articles
            </h3>
            <CardRepeater
              items={branchNews.articles}
              onUpdate={(updated) => {
                setBranchNews((prev) => ({ ...prev, articles: updated }))
                markDirty()
              }}
              title="Articles"
              itemName="Article"
              getItemSummary={(a) => `${a.title || 'Untitled'} (${a.source || ''})`}
              newItemTemplate={{
                title: '',
                source: '',
                sourceBadge: '',
                date: '',
                category: 'rankings',
                image: '',
                excerpt: '',
                fullText: '',
                tagsText: '',
                externalLink: '',
              }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FieldEditor
                      label="Headline"
                      value={item.title}
                      onChange={(v) => updateField('title', v)}
                    />
                    <FieldEditor
                      label="Source Publication"
                      value={item.source}
                      onChange={(v) => updateField('source', v)}
                    />
                    <FieldEditor
                      label="Source Badge"
                      value={item.sourceBadge}
                      onChange={(v) => updateField('sourceBadge', v)}
                    />
                    <FieldEditor
                      label="Date"
                      value={item.date}
                      onChange={(v) => updateField('date', v)}
                      placeholder="e.g. January 2026"
                    />
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-brand-charcoal">
                        Category
                      </label>
                      <CustomSelect
                        value={item.category || 'rankings'}
                        onChange={(v) => updateField('category', v)}
                        options={
                          branchCategorySelectOptions.length > 0
                            ? branchCategorySelectOptions
                            : [{ value: 'rankings', label: 'National Rankings' }]
                        }
                      />
                    </div>
                    <FieldEditor
                      label="External Link"
                      value={item.externalLink}
                      onChange={(v) => updateField('externalLink', v)}
                      placeholder="https://..."
                    />
                  </div>
                  <ImageUrlPicker
                    label="Article Cover Image"
                    value={item.image || ''}
                    onChange={(v) => updateField('image', v)}
                    scope="dlf-sahibabad"
                  />
                  <FieldEditor
                    label="Tags (comma-separated)"
                    value={item.tagsText || ''}
                    onChange={(v) => updateField('tagsText', v)}
                  />
                  <FieldEditor
                    label="Excerpt"
                    type="textarea"
                    rows={2}
                    value={item.excerpt}
                    onChange={(v) => updateField('excerpt', v)}
                  />
                  <FieldEditor
                    label="Full Story Text"
                    type="textarea"
                    rows={5}
                    value={item.fullText}
                    onChange={(v) => updateField('fullText', v)}
                  />
                </div>
              )}
            />
          </div>
        </>
      )}

      <SaveBar
        onSave={handleSave}
        onReset={handleReset}
        isDirty={isDirty}
        isSaving={isSaving}
        error={saveError}
        lastSavedAt={lastSavedAt}
      />
    </div>
  )
}
