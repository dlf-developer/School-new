import React, { useState, useEffect } from 'react'
import { useSiteData } from '../../hooks/useSiteData'
import FieldEditor from '../components/FieldEditor'
import CardRepeater from '../components/CardRepeater'
import SaveBar from '../components/SaveBar'
import AdminModal from '../components/AdminModal'
import SectionSummaryCard from '../components/SectionSummaryCard'
import { Columns } from 'lucide-react'
import { useFeedback } from '../context/FeedbackContext'

export default function PillarsEditor() {
  const { toast, confirm } = useFeedback()
  const { global, saveGlobal, resetGlobal, setSectionDirty, lastSavedMap } = useSiteData()
  const [pillarsData, setPillarsData] = useState(global.pillars)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(lastSavedMap?.['global:pillars'] || null)
  const [isHeaderModalOpen, setIsHeaderModalOpen] = useState(false)
  const [headerDraft, setHeaderDraft] = useState(null)

  useEffect(() => {
    if (!isDirty) {
      setPillarsData(global.pillars)
    }
  }, [global.pillars, isDirty])

  useEffect(() => {
    setSectionDirty('pillars', isDirty)
    return () => setSectionDirty('pillars', false)
  }, [isDirty, setSectionDirty])

  const handleFieldChange = (field, value) => {
    setPillarsData(prev => ({ ...prev, [field]: value }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleUpdateCards = (updatedCards) => {
    setPillarsData(prev => ({ ...prev, cards: updatedCards }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await saveGlobal('pillars', pillarsData)
      if (res?.data !== undefined) setPillarsData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Educational Pillars saved.')
    } catch (err) {
      setSaveError(err.message || 'Failed to save Pillars.')
      toast.error(err.message || 'Failed to save Pillars.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Educational Pillars?',
      message: 'Restore default Pillars content and overwrite current saved data?',
      confirmLabel: 'Reset Defaults',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await resetGlobal('pillars')
      if (res?.data !== undefined) setPillarsData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Educational Pillars reset to defaults.')
    } catch (err) {
      setSaveError(err.message || 'Failed to reset Pillars.')
      toast.error(err.message || 'Failed to reset Pillars.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 pb-28">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Columns className="h-5 w-5 text-brand-greenDeep" />
            Educational Pillars Editor
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Edit the "What Sets Us Apart" pillars section showing core values and methodologies.
          </p>
        </div>
      </div>

      {/* Header Summary Card */}
      <SectionSummaryCard
        title="Section Header Content"
        subtitle="Displayed above the educational pillars cards."
        icon={Columns}
        actionLabel="Edit Header"
        onEdit={() => {
          setHeaderDraft({
            sectionLabel: pillarsData?.sectionLabel || '',
            sectionTitle: pillarsData?.sectionTitle || '',
            sectionSubtitle: pillarsData?.sectionSubtitle || '',
          })
          setIsHeaderModalOpen(true)
        }}
        fields={[
          { label: 'Section Label', value: pillarsData?.sectionLabel },
          { label: 'Section Title', value: pillarsData?.sectionTitle },
          { label: 'Subtitle', value: pillarsData?.sectionSubtitle, full: true },
        ]}
      />

      <AdminModal
        isOpen={isHeaderModalOpen && headerDraft !== null}
        onClose={() => setIsHeaderModalOpen(false)}
        isDirty={
          Boolean(headerDraft) &&
          (headerDraft.sectionLabel !== (pillarsData?.sectionLabel || '') ||
            headerDraft.sectionTitle !== (pillarsData?.sectionTitle || '') ||
            headerDraft.sectionSubtitle !== (pillarsData?.sectionSubtitle || ''))
        }
        title="Edit Pillars Section Header"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsHeaderModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setPillarsData((prev) => ({ ...prev, ...headerDraft }))
                setIsDirty(true)
                setSaveError('')
                setIsHeaderModalOpen(false)
              }}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              Apply Changes
            </button>
          </>
        }
      >
        {headerDraft && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldEditor
                label="Section Label"
                value={headerDraft.sectionLabel}
                onChange={(val) => setHeaderDraft((p) => ({ ...p, sectionLabel: val }))}
              />
              <FieldEditor
                label="Section Title"
                value={headerDraft.sectionTitle}
                onChange={(val) => setHeaderDraft((p) => ({ ...p, sectionTitle: val }))}
              />
            </div>
            <FieldEditor
              label="Section Subtitle"
              type="textarea"
              value={headerDraft.sectionSubtitle}
              onChange={(val) => setHeaderDraft((p) => ({ ...p, sectionSubtitle: val }))}
              rows={3}
            />
          </div>
        )}
      </AdminModal>

      {/* Cards Repeater */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
        <CardRepeater
          items={pillarsData?.cards || []}
          onUpdate={handleUpdateCards}
          itemName="Pillar Card"
          newItemTemplate={{ icon: 'Brain', title: 'New Pillar', desc: 'Pillar description details...' }}
          renderItemForm={(item, index, updateField) => (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldEditor
                  label="Card Icon Name"
                  value={item.icon}
                  onChange={(val) => updateField('icon', val)}
                  placeholder="e.g. Brain, Heart, Globe"
                  description="Lucide icon string"
                  className="md:col-span-1"
                />
                <FieldEditor
                  label="Card Title"
                  value={item.title}
                  onChange={(val) => updateField('title', val)}
                  placeholder="e.g. Value Education"
                  description="Title of pillar card"
                  className="md:col-span-2"
                />
              </div>
              <FieldEditor
                label="Card Description"
                type="textarea"
                value={item.desc}
                onChange={(val) => updateField('desc', val)}
                placeholder="Write pillar description details..."
                description="Long description inside card"
                rows={3}
              />
            </div>
          )}
        />
      </div>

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
