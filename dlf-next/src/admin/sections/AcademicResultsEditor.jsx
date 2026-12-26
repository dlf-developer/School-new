'use client'

import React, { useState, useEffect, useMemo, useRef } from 'react'
import {
  Trophy,
  Plus,
  Trash2,
  ClipboardPaste,
  AlertCircle,
  CheckCircle2,
  Award,
  BarChart3,
  Users,
  Edit3,
} from 'lucide-react'
import { useSiteData } from '../../hooks/useSiteData'
import { useFeedback } from '../context/FeedbackContext'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'
import CardRepeater from '../components/CardRepeater'
import ImageUrlPicker from '../components/ImageUrlPicker'
import SaveBar from '../components/SaveBar'
import AdminModal from '../components/AdminModal'
import SectionSummaryCard from '../components/SectionSummaryCard'
import { dlpsBoardResults2026 } from '../../data/schools/dlps/academicResultsData'
import { dlwsBoardResults2026 } from '../../data/schools/dlws/academicResultsData'

function getDefaultResults(schoolId) {
  const base = schoolId === 'dlf-greater-noida' ? dlwsBoardResults2026 : dlpsBoardResults2026
  return JSON.parse(JSON.stringify(base))
}

function hydrateWithIds(list, nonce) {
  if (!Array.isArray(list)) return []
  return list.map((entry, idx) => ({
    ...entry,
    id: entry.id || `board-${nonce}-${idx}`,
    topper: {
      name: entry.topper?.name || '',
      score: entry.topper?.score || '',
      role: entry.topper?.role || 'School Topper',
      highlight: entry.topper?.highlight || '',
    },
    metrics: Array.isArray(entry.metrics)
      ? entry.metrics.map((m, mIdx) => ({
          id: m.id || `metric-${nonce}-${idx}-${mIdx}`,
          label: m.label || '',
          value: m.value || '',
          sub: m.sub || '',
        }))
      : [],
    roster: Array.isArray(entry.roster)
      ? entry.roster.map((r, rIdx) => ({
          id: r.id || `student-${nonce}-${idx}-${rIdx}`,
          name: r.name || '',
          score: r.score || '',
        }))
      : [],
  }))
}

function parseRosterBulkText(text) {
  const lines = String(text || '').split(/\r?\n/)
  const valid = []
  const invalid = []

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim()
    if (!trimmed) return

    const match = trimmed.match(/^(.+?)\s*(?:\t|[-–—:]|,)\s*([0-9]+(?:\.[0-9]+)?\s*%?)$/)
    if (!match) {
      invalid.push({ lineNumber: idx + 1, raw: trimmed })
      return
    }
    const name = match[1].trim()
    let score = match[2].trim()
    if (!name || !score) {
      invalid.push({ lineNumber: idx + 1, raw: trimmed })
      return
    }
    if (/^[0-9]+(?:\.[0-9]+)?$/.test(score)) {
      score = `${score}%`
    }
    valid.push({ name, score })
  })

  return { valid, invalid }
}

function pickDetailsSnapshot(entry) {
  return {
    grade: entry?.grade || '',
    label: entry?.label || '',
    shortLabel: entry?.shortLabel || '',
    tag: entry?.tag || '',
    headline: entry?.headline || '',
    description: entry?.description || '',
    image: entry?.image || '',
    downloadName: entry?.downloadName || '',
    extraBadge: entry?.extraBadge || '',
    topper: {
      name: entry?.topper?.name || '',
      score: entry?.topper?.score || '',
      role: entry?.topper?.role || 'School Topper',
      highlight: entry?.topper?.highlight || '',
    },
  }
}

export default function AcademicResultsEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const { schools, saveSchoolFull, setSectionDirty, lastSavedMap } = useSiteData()

  const userScope = currentUser?.schoolScope || 'all'
  const isScoped =
    currentUser?.role !== 'superadmin' &&
    ['dlf-sahibabad', 'dlf-greater-noida'].includes(userScope)

  const [selectedSchoolId, setSelectedSchoolId] = useState(
    isScoped ? userScope : 'dlf-sahibabad'
  )
  const [resultsList, setResultsList] = useState([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [bulkText, setBulkText] = useState('')
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(null)
  const [isUsingStaticFallback, setIsUsingStaticFallback] = useState(false)

  // Result Details / Add Session modal state ('new' | number | null)
  const [detailsModalTarget, setDetailsModalTarget] = useState(null)
  const [detailsDraft, setDetailsDraft] = useState(null)
  const [detailsBaseline, setDetailsBaseline] = useState('')

  const loadedSchoolIdRef = useRef(null)
  const nonceRef = useRef(0)

  useEffect(() => {
    const sourceSchool = schools[selectedSchoolId]
    if (!sourceSchool) return
    const branchChanged = loadedSchoolIdRef.current !== selectedSchoolId
    if (branchChanged || !isDirty) {
      loadedSchoolIdRef.current = selectedSchoolId
      nonceRef.current += 1
      const hasDbResults =
        Array.isArray(sourceSchool.boardResults) && sourceSchool.boardResults.length > 0
      const seed = hasDbResults
        ? JSON.parse(JSON.stringify(sourceSchool.boardResults))
        : getDefaultResults(selectedSchoolId)
      setResultsList(hydrateWithIds(seed, nonceRef.current))
      setIsUsingStaticFallback(!hasDbResults)
      setLastSavedAt(lastSavedMap?.[`school:${selectedSchoolId}`] || null)
      if (branchChanged) {
        setActiveIndex(0)
        setBulkText('')
        setIsDirty(false)
        setSaveError('')
      }
    }
  }, [selectedSchoolId, schools, isDirty, lastSavedMap])

  useEffect(() => {
    setSectionDirty('academicResults', isDirty)
    return () => setSectionDirty('academicResults', false)
  }, [isDirty, setSectionDirty])

  const activeEntry = resultsList[activeIndex] || null
  const parsedBulk = useMemo(() => parseRosterBulkText(bulkText), [bulkText])
  const isDetailsDirty =
    detailsModalTarget !== null && JSON.stringify(detailsDraft) !== detailsBaseline

  const markDirty = () => {
    setIsDirty(true)
    setSaveError('')
  }

  const updateActiveEntry = (patch) => {
    setResultsList((prev) =>
      prev.map((item, idx) => (idx === activeIndex ? { ...item, ...patch } : item))
    )
    markDirty()
  }

  const openAddSessionModal = () => {
    const draft = pickDetailsSnapshot({
      grade: 'Class XII',
      label: 'Class XII Boards (New)',
      shortLabel: 'New Session',
      tag: 'CBSE BOARD RESULT',
      headline: 'Powered By Consistency. Defined By Excellence.',
      downloadName: 'CBSE-Board-Result.jpg',
      topper: { name: '', score: '', role: 'School Topper', highlight: '' },
    })
    setDetailsDraft(draft)
    setDetailsBaseline(JSON.stringify(draft))
    setDetailsModalTarget('new')
  }

  const openEditDetailsModal = (idx) => {
    const draft = pickDetailsSnapshot(resultsList[idx])
    setDetailsDraft(draft)
    setDetailsBaseline(JSON.stringify(draft))
    setDetailsModalTarget(idx)
  }

  const closeDetailsModal = () => {
    setDetailsModalTarget(null)
    setDetailsDraft(null)
    setDetailsBaseline('')
  }

  const handleSaveDetailsModal = () => {
    if (!detailsDraft) return
    if (detailsModalTarget === 'new') {
      nonceRef.current += 1
      const stamp = `${nonceRef.current}-${Date.now()}`
      const newEntry = {
        id: `session-${stamp}`,
        ...detailsDraft,
        metrics: [
          { id: `metric-${stamp}-1`, label: 'Pass Rate', value: '100%', sub: 'Full Batch' },
        ],
        roster: [],
      }
      setResultsList((prev) => [...prev, newEntry])
      setActiveIndex(resultsList.length)
    } else if (typeof detailsModalTarget === 'number') {
      setResultsList((prev) =>
        prev.map((item, idx) =>
          idx === detailsModalTarget ? { ...item, ...detailsDraft } : item
        )
      )
    }
    markDirty()
    closeDetailsModal()
  }

  const handleDeleteSession = async (idxToRemove) => {
    if (resultsList.length <= 1) {
      toast.warning('At least one board result class/session must remain.')
      return
    }
    const target = resultsList[idxToRemove]
    const ok = await confirm({
      title: `Remove ${target?.label || 'Result Entry'}?`,
      message: 'Do you want to remove this class/session from your draft? Click Save Changes to persist.',
      confirmLabel: 'Remove Session',
      tone: 'danger',
    })
    if (!ok) return
    setResultsList((prev) => prev.filter((_, idx) => idx !== idxToRemove))
    setActiveIndex((prev) => (prev >= idxToRemove ? Math.max(0, prev - 1) : prev))
    markDirty()
  }

  const handleApplyBulk = (mode) => {
    if (parsedBulk.valid.length === 0) {
      toast.warning('No valid student lines found to import.')
      return
    }
    nonceRef.current += 1
    const newRows = parsedBulk.valid.map((row, idx) => ({
      id: `bulk-${nonceRef.current}-${idx}`,
      name: row.name,
      score: row.score,
    }))
    const currentRoster = Array.isArray(activeEntry?.roster) ? activeEntry.roster : []
    const nextRoster = mode === 'replace' ? newRows : [...currentRoster, ...newRows]
    updateActiveEntry({ roster: nextRoster })
    setBulkText('')
    setIsBulkModalOpen(false)
    toast.success(
      mode === 'replace'
        ? `Replaced roster with ${newRows.length} student(s).`
        : `Appended ${newRows.length} student(s) to roster.`
    )
  }

  const handleSave = async () => {
    const sourceSchool = schools[selectedSchoolId]
    if (!sourceSchool) return
    try {
      setIsSaving(true)
      setSaveError('')
      const sanitized = resultsList.map((entry) => ({
        ...entry,
        grade: String(entry.grade || '').trim(),
        label: String(entry.label || '').trim(),
        shortLabel: String(entry.shortLabel || entry.label || '').trim(),
        tag: String(entry.tag || '').trim(),
        metrics: Array.isArray(entry.metrics)
          ? entry.metrics.filter((m) => String(m.label || '').trim() || String(m.value || '').trim())
          : [],
        roster: Array.isArray(entry.roster)
          ? entry.roster.filter((r) => String(r.name || '').trim() || String(r.score || '').trim())
          : [],
      }))

      const payload = { ...sourceSchool, boardResults: sanitized }
      const res = await saveSchoolFull(selectedSchoolId, payload)
      const savedResults = res?.data?.boardResults || sanitized
      nonceRef.current += 1
      setResultsList(hydrateWithIds(savedResults, nonceRef.current))
      setIsUsingStaticFallback(false)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success(`Saved academic results for ${sourceSchool.name}.`)
    } catch (err) {
      setSaveError(err.message || 'Failed to save academic results.')
      toast.error(err.message || 'Failed to save academic results.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Academic Results?',
      message:
        'Restore default Class X & Class XII board results for this branch? This overwrites saved edits in MongoDB.',
      confirmLabel: 'Reset Results',
      tone: 'danger',
    })
    if (!ok) return
    const sourceSchool = schools[selectedSchoolId]
    if (!sourceSchool) return
    try {
      setIsSaving(true)
      setSaveError('')
      const defaults = getDefaultResults(selectedSchoolId)
      const payload = { ...sourceSchool, boardResults: defaults }
      const res = await saveSchoolFull(selectedSchoolId, payload)
      nonceRef.current += 1
      setResultsList(hydrateWithIds(res?.data?.boardResults || defaults, nonceRef.current))
      setActiveIndex(0)
      setBulkText('')
      setIsUsingStaticFallback(false)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Academic results reset to branch defaults.')
    } catch (err) {
      setSaveError(err.message || 'Failed to reset academic results.')
      toast.error(err.message || 'Failed to reset academic results.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 pb-28">
      {/* Header & Branch Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-200 gap-4">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Trophy className="h-5 w-5 text-brand-greenDeep" />
            Academic Results &amp; Board Toppers
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Select a class session to edit its banner, topper spotlight, metrics, and student roster via modals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[230px]">
            <CustomSelect
              value={selectedSchoolId}
              disabled={isScoped}
              onChange={async (val) => {
                if (val === selectedSchoolId) return
                if (isDirty) {
                  const ok = await confirm({
                    title: 'Switch Branch?',
                    message: 'You have unsaved academic result edits. Discard them and switch branch?',
                    confirmLabel: 'Discard & Switch',
                    cancelLabel: 'Keep Editing',
                    tone: 'danger',
                  })
                  if (!ok) return
                }
                setSelectedSchoolId(val)
              }}
              options={[
                { value: 'dlf-sahibabad', label: 'DLF Public School, Sahibabad' },
                { value: 'dlf-greater-noida', label: 'DLF World School, Greater Noida' },
              ].filter((opt) => !isScoped || opt.value === userScope)}
            />
          </div>
          <button
            type="button"
            onClick={openAddSessionModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4 text-brand-goldlight" />
            Add Session
          </button>
        </div>
      </div>

      {isUsingStaticFallback && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            Showing built-in baseline results for this branch. Save Changes once to store them in MongoDB.
          </span>
        </div>
      )}

      {/* Class / Session List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {resultsList.map((entry, idx) => {
          const isSelected = idx === activeIndex
          return (
            <div
              key={entry.id}
              onClick={() => setActiveIndex(idx)}
              className={`bg-white rounded-2xl border p-4 flex items-center justify-between gap-4 cursor-pointer transition-all ${
                isSelected
                  ? 'border-brand-greenDeep ring-2 ring-brand-greenDeep/15 shadow-sm'
                  : 'border-gray-200 hover:border-brand-greenDeep/40'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {entry.image ? (
                  <img
                    src={entry.image}
                    alt={entry.label}
                    className="w-16 h-12 rounded-lg object-cover border border-gray-200 shrink-0 bg-brand-bg"
                  />
                ) : (
                  <div className="w-16 h-12 rounded-lg bg-brand-bg border border-gray-200 flex items-center justify-center shrink-0">
                    <Trophy className="h-5 w-5 text-brand-greenDeep/50" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-brand-charcoal truncate">
                      {entry.label || entry.shortLabel || `Result #${idx + 1}`}
                    </h3>
                    {isSelected && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-brand-greenDeep text-white uppercase font-bold">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-brand-muted truncate mt-0.5">
                    Topper: {entry.topper?.name || '—'} {entry.topper?.score ? `(${entry.topper.score})` : ''}
                    {' · '}
                    {(entry.metrics || []).length} metrics · {(entry.roster || []).length} students
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setActiveIndex(idx)
                    openEditDetailsModal(idx)
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/40 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                {resultsList.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteSession(idx)
                    }}
                    className="p-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 cursor-pointer"
                    title="Remove session"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Selected Session Details & Lists */}
      {activeEntry && (
        <div className="space-y-6">
          <SectionSummaryCard
            title={activeEntry.label || activeEntry.grade || 'Selected Session'}
            subtitle={activeEntry.tag || 'Board Result Banner & Topper Spotlight'}
            icon={Award}
            thumbnail={activeEntry.image}
            actionLabel="Edit Banner & Topper"
            onEdit={() => openEditDetailsModal(activeIndex)}
            fields={[
              { label: 'School Topper', value: activeEntry.topper?.name },
              { label: 'Topper Score', value: activeEntry.topper?.score },
              { label: 'Badge', value: activeEntry.extraBadge },
              { label: 'Headline', value: activeEntry.headline, full: true },
              { label: 'Topper Highlight', value: activeEntry.topper?.highlight, full: true },
            ]}
          />

          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider">
              <BarChart3 className="h-4 w-4" />
              Performance Metrics
            </div>
            <CardRepeater
              items={activeEntry.metrics || []}
              onUpdate={(updated) => updateActiveEntry({ metrics: updated })}
              title="Board Metrics"
              itemName="Metric"
              getItemSummary={(item) => `${item.label || 'Untitled'}: ${item.value || ''}`}
              getItemMeta={(item) => item.sub || ''}
              newItemTemplate={{ label: 'School Average', value: '88%', sub: 'Batch Average' }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FieldEditor
                    label="Metric Label"
                    value={item.label || ''}
                    onChange={(v) => updateField('label', v)}
                    placeholder="e.g. Perfect 100s"
                  />
                  <FieldEditor
                    label="Value"
                    value={item.value || ''}
                    onChange={(v) => updateField('value', v)}
                    placeholder="e.g. 53"
                  />
                  <FieldEditor
                    label="Subtitle"
                    value={item.sub || ''}
                    onChange={(v) => updateField('sub', v)}
                    placeholder="e.g. In Various Subjects"
                  />
                </div>
              )}
            />
          </div>

          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider">
                <Users className="h-4 w-4" />
                Top Scorers Roster ({(activeEntry.roster || []).length})
              </div>
              <button
                type="button"
                onClick={() => setIsBulkModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:border-brand-greenDeep/40 text-xs font-semibold text-brand-charcoal hover:text-brand-greenDeep transition-colors cursor-pointer"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                Bulk Import
              </button>
            </div>

            <CardRepeater
              items={activeEntry.roster || []}
              onUpdate={(updated) => updateActiveEntry({ roster: updated })}
              itemName="Student"
              getItemSummary={(item) => item.name || 'Unnamed'}
              getItemMeta={(item) => item.score || ''}
              newItemTemplate={{ name: '', score: '' }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FieldEditor
                    label="Student Name"
                    value={item.name || ''}
                    onChange={(v) => updateField('name', v)}
                    placeholder="e.g. Janya Babbar"
                  />
                  <FieldEditor
                    label="Score"
                    value={item.score || ''}
                    onChange={(v) => updateField('score', v)}
                    placeholder="e.g. 98.00%"
                  />
                </div>
              )}
            />
          </div>
        </div>
      )}

      {/* Add / Edit Result Details & Topper Modal */}
      <AdminModal
        isOpen={detailsModalTarget !== null && detailsDraft !== null}
        onClose={closeDetailsModal}
        isDirty={isDetailsDirty}
        title={
          detailsModalTarget === 'new'
            ? 'Add New Board Result Session'
            : `Edit Result Details — ${detailsDraft?.label || ''}`
        }
        subtitle="Update poster image, headline metadata, and topper spotlight."
        size="xl"
        footer={
          <>
            <button
              type="button"
              onClick={closeDetailsModal}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveDetailsModal}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              {detailsModalTarget === 'new' ? 'Create Session' : 'Update Details'}
            </button>
          </>
        }
      >
        {detailsDraft && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FieldEditor
                label="Grade Label"
                value={detailsDraft.grade}
                onChange={(v) => setDetailsDraft((p) => ({ ...p, grade: v }))}
                placeholder="e.g. Class XII"
              />
              <FieldEditor
                label="Full Tab Title"
                value={detailsDraft.label}
                onChange={(v) => setDetailsDraft((p) => ({ ...p, label: v }))}
                placeholder="e.g. Class XII Boards 2026"
              />
              <FieldEditor
                label="Short Tab Label"
                value={detailsDraft.shortLabel}
                onChange={(v) => setDetailsDraft((p) => ({ ...p, shortLabel: v }))}
                placeholder="e.g. Class XII (2026)"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldEditor
                label="Eyebrow Tag"
                value={detailsDraft.tag}
                onChange={(v) => setDetailsDraft((p) => ({ ...p, tag: v }))}
              />
              <FieldEditor
                label="Highlight Badge Text"
                value={detailsDraft.extraBadge}
                onChange={(v) => setDetailsDraft((p) => ({ ...p, extraBadge: v }))}
              />
            </div>

            <FieldEditor
              label="Headline"
              value={detailsDraft.headline}
              onChange={(v) => setDetailsDraft((p) => ({ ...p, headline: v }))}
            />

            <FieldEditor
              label="Summary Description"
              type="textarea"
              rows={3}
              value={detailsDraft.description}
              onChange={(v) => setDetailsDraft((p) => ({ ...p, description: v }))}
            />

            <ImageUrlPicker
              label="Official Result Poster Image"
              value={detailsDraft.image}
              onChange={(v) => setDetailsDraft((p) => ({ ...p, image: v }))}
              scope={selectedSchoolId}
            />

            <FieldEditor
              label="Poster Download Filename"
              value={detailsDraft.downloadName}
              onChange={(v) => setDetailsDraft((p) => ({ ...p, downloadName: v }))}
            />

            <div className="border-t border-gray-200 pt-4 space-y-4">
              <h4 className="text-xs font-bold text-brand-greenDeep uppercase tracking-wider flex items-center gap-1.5">
                <Award className="h-4 w-4 text-brand-gold" />
                School Topper Spotlight
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldEditor
                  label="Topper Name"
                  value={detailsDraft.topper?.name || ''}
                  onChange={(v) =>
                    setDetailsDraft((p) => ({ ...p, topper: { ...p.topper, name: v } }))
                  }
                />
                <FieldEditor
                  label="Aggregate Score"
                  value={detailsDraft.topper?.score || ''}
                  onChange={(v) =>
                    setDetailsDraft((p) => ({ ...p, topper: { ...p.topper, score: v } }))
                  }
                />
                <FieldEditor
                  label="Role / Title"
                  value={detailsDraft.topper?.role || ''}
                  onChange={(v) =>
                    setDetailsDraft((p) => ({ ...p, topper: { ...p.topper, role: v } }))
                  }
                />
              </div>
              <FieldEditor
                label="Achievement Highlight"
                value={detailsDraft.topper?.highlight || ''}
                onChange={(v) =>
                  setDetailsDraft((p) => ({ ...p, topper: { ...p.topper, highlight: v } }))
                }
              />
            </div>
          </div>
        )}
      </AdminModal>

      {/* Bulk Import Modal */}
      <AdminModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        title="Bulk Import Students"
        subtitle="Paste one student per line (Name - Score, Name: Score, Name, Score, or tab-separated). Malformed lines are flagged and skipped."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsBulkModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={parsedBulk.valid.length === 0}
              onClick={() => handleApplyBulk('replace')}
              className="px-4 py-2 rounded-xl bg-white hover:bg-red-50 border border-red-200 text-red-700 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Replace Roster
            </button>
            <button
              type="button"
              disabled={parsedBulk.valid.length === 0}
              onClick={() => handleApplyBulk('append')}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              Append {parsedBulk.valid.length} Student(s)
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <textarea
            rows={6}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={'Riddhima Tyagi - 98.40%\nJanya Babbar - 98.00%\nAnya Chugh, 97.00%'}
            className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-xs text-brand-charcoal focus:outline-none focus:ring-2 focus:ring-brand-greenDeep/25 focus:border-brand-greenDeep font-mono"
          />
          {bulkText.trim().length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {parsedBulk.valid.length} valid row(s) ready
                </span>
                {parsedBulk.invalid.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-amber-800 font-semibold">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {parsedBulk.invalid.length} skipped line(s)
                  </span>
                )}
              </div>
              {parsedBulk.invalid.length > 0 && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-900 space-y-1">
                  <p className="font-semibold">Lines skipped (expected Name - Score):</p>
                  {parsedBulk.invalid.slice(0, 5).map((bad) => (
                    <p key={bad.lineNumber} className="font-mono truncate">
                      Line {bad.lineNumber}: {bad.raw}
                    </p>
                  ))}
                  {parsedBulk.invalid.length > 5 && (
                    <p>...and {parsedBulk.invalid.length - 5} more.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </AdminModal>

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
