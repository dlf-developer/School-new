import React, { useState, useEffect } from 'react'
import { useSiteData } from '../../hooks/useSiteData'
import FieldEditor from '../components/FieldEditor'
import CardRepeater from '../components/CardRepeater'
import ImageUrlPicker from '../components/ImageUrlPicker'
import SaveBar from '../components/SaveBar'
import AdminModal from '../components/AdminModal'
import SectionSummaryCard from '../components/SectionSummaryCard'
import { Brain } from 'lucide-react'
import { useFeedback } from '../context/FeedbackContext'

export default function ThinkingSchoolEditor() {
  const { toast, confirm } = useFeedback()
  const { global, saveGlobal, resetGlobal, setSectionDirty, lastSavedMap } = useSiteData()
  const [thinkingData, setThinkingData] = useState(global.thinkingSchool)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(lastSavedMap?.['global:thinkingSchool'] || null)
  const [editKey, setEditKey] = useState(null)
  const [draft, setDraft] = useState({})
  const [baseline, setBaseline] = useState('')

  const openModal = (key, data) => {
    setDraft(data)
    setBaseline(JSON.stringify(data))
    setEditKey(key)
  }
  const closeModal = () => {
    setEditKey(null)
    setDraft({})
    setBaseline('')
  }
  const applyModal = () => {
    setThinkingData((prev) => ({ ...prev, ...draft }))
    setIsDirty(true)
    setSaveError('')
    closeModal()
  }

  useEffect(() => {
    if (!isDirty) {
      setThinkingData(global.thinkingSchool)
    }
  }, [global.thinkingSchool, isDirty])

  useEffect(() => {
    setSectionDirty('thinkingSchool', isDirty)
    return () => setSectionDirty('thinkingSchool', false)
  }, [isDirty, setSectionDirty])

  const handleFieldChange = (field, value) => {
    setThinkingData(prev => ({ ...prev, [field]: value }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleUpdatePillars = (updatedPillars) => {
    setThinkingData(prev => ({ ...prev, pillars: updatedPillars }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleUpdateGallery = (updatedGallery) => {
    setThinkingData(prev => ({ ...prev, gallery: updatedGallery }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await saveGlobal('thinkingSchool', thinkingData)
      if (res?.data !== undefined) setThinkingData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Thinking School saved.')
    } catch (err) {
      setSaveError(err.message || 'Failed to save Thinking School.')
      toast.error(err.message || 'Failed to save Thinking School.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Thinking School?',
      message: 'Restore default Thinking School content and overwrite current saved data?',
      confirmLabel: 'Reset Defaults',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await resetGlobal('thinkingSchool')
      if (res?.data !== undefined) setThinkingData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Thinking School reset to defaults.')
    } catch (err) {
      setSaveError(err.message || 'Failed to reset Thinking School.')
      toast.error(err.message || 'Failed to reset Thinking School.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 pb-28">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Brain className="h-5 w-5 text-brand-greenDeep" />
            Thinking School Editor
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Manage the content, pedagogical pillars, and photo gallery for the "Thinking School" section.
          </p>
        </div>
      </div>

      {/* Hero Content Summary Card */}
      <SectionSummaryCard
        title="Introductory Header Content"
        icon={Brain}
        actionLabel="Edit Intro"
        onEdit={() =>
          openModal('hero', {
            heroTitle: thinkingData?.heroTitle || '',
            heroQuote: thinkingData?.heroQuote || '',
            heroIntro: thinkingData?.heroIntro || '',
          })
        }
        fields={[
          { label: 'Hero Title', value: thinkingData?.heroTitle, full: true },
          { label: 'Hero Quote', value: thinkingData?.heroQuote, full: true },
          { label: 'Intro Text', value: thinkingData?.heroIntro, full: true },
        ]}
      />

      {/* Pillars Section */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
        <CardRepeater
          items={thinkingData?.pillars || []}
          onUpdate={handleUpdatePillars}
          title="Pedagogical Pillars"
          itemName="Pillar"
          newItemTemplate={{ title: 'New Pillar Title', desc: 'Pillar description detail text...' }}
          renderItemForm={(item, index, updateField) => (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FieldEditor
                label="Pillar Title"
                value={item.title}
                onChange={(val) => updateField('title', val)}
                placeholder="e.g. Critical Thinking"
                className="md:col-span-1"
              />
              <FieldEditor
                label="Description"
                type="textarea"
                value={item.desc}
                onChange={(val) => updateField('desc', val)}
                placeholder="Write description content..."
                rows={2}
                className="md:col-span-2"
              />
            </div>
          )}
        />
      </div>

      {/* Gallery Section */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
        <CardRepeater
          items={thinkingData?.gallery || []}
          onUpdate={handleUpdateGallery}
          title="Photo Gallery Grid"
          itemName="Gallery Image"
          newItemTemplate={{ src: '/images/thinking-default.jpg', title: 'Gallery Photo Title' }}
          renderItemForm={(item, index, updateField) => (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ImageUrlPicker
                label="Image URL/Path"
                value={item.src}
                onChange={(val) => updateField('src', val)}
                description="Relative image path (e.g. /images/img.jpg)"
              />
              <FieldEditor
                label="Image Title Caption"
                value={item.title}
                onChange={(val) => updateField('title', val)}
                placeholder="e.g. Creative Class Activities"
                description="Caption visible on image hover"
              />
            </div>
          )}
        />
      </div>

      {/* Closing Summary Card */}
      <SectionSummaryCard
        title="Closing Section Details"
        icon={Brain}
        actionLabel="Edit Closing"
        onEdit={() =>
          openModal('closing', {
            closingTitle: thinkingData?.closingTitle || '',
            closingText: thinkingData?.closingText || '',
            closingQuote: thinkingData?.closingQuote || '',
          })
        }
        fields={[
          { label: 'Closing Title', value: thinkingData?.closingTitle, full: true },
          { label: 'Body Text', value: thinkingData?.closingText, full: true },
          { label: 'Highlight Quote', value: thinkingData?.closingQuote, full: true },
        ]}
      />

      <AdminModal
        isOpen={Boolean(editKey)}
        onClose={closeModal}
        isDirty={Boolean(editKey) && JSON.stringify(draft) !== baseline}
        title={editKey === 'hero' ? 'Edit Thinking School Intro' : 'Edit Closing Section'}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyModal}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              Apply Changes
            </button>
          </>
        }
      >
        {editKey === 'hero' ? (
          <div className="space-y-4">
            <FieldEditor label="Hero Title" value={draft.heroTitle || ''} onChange={(v) => setDraft((p) => ({ ...p, heroTitle: v }))} />
            <FieldEditor label="Hero Quote Callout" type="textarea" rows={3} value={draft.heroQuote || ''} onChange={(v) => setDraft((p) => ({ ...p, heroQuote: v }))} />
            <FieldEditor label="Hero Intro Text" type="textarea" rows={4} value={draft.heroIntro || ''} onChange={(v) => setDraft((p) => ({ ...p, heroIntro: v }))} />
          </div>
        ) : (
          <div className="space-y-4">
            <FieldEditor label="Closing Section Title" value={draft.closingTitle || ''} onChange={(v) => setDraft((p) => ({ ...p, closingTitle: v }))} />
            <FieldEditor label="Closing Body Text" type="textarea" rows={4} value={draft.closingText || ''} onChange={(v) => setDraft((p) => ({ ...p, closingText: v }))} />
            <FieldEditor label="Closing Highlight Quote" type="textarea" rows={3} value={draft.closingQuote || ''} onChange={(v) => setDraft((p) => ({ ...p, closingQuote: v }))} />
          </div>
        )}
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
