import React, { useState, useEffect } from 'react'
import { useSiteData } from '../../hooks/useSiteData'
import FieldEditor from '../components/FieldEditor'
import CardRepeater from '../components/CardRepeater'
import SaveBar from '../components/SaveBar'
import AdminModal from '../components/AdminModal'
import SectionSummaryCard from '../components/SectionSummaryCard'
import { MessageSquareQuote } from 'lucide-react'
import { useFeedback } from '../context/FeedbackContext'

export default function TestimonialsEditor() {
  const { toast, confirm } = useFeedback()
  const { global, saveGlobal, resetGlobal, setSectionDirty, lastSavedMap } = useSiteData()
  const [testimonialsData, setTestimonialsData] = useState(global.testimonials)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(lastSavedMap?.['global:testimonials'] || null)
  const [isHeaderModalOpen, setIsHeaderModalOpen] = useState(false)
  const [headerDraft, setHeaderDraft] = useState(null)

  useEffect(() => {
    if (!isDirty) {
      setTestimonialsData(global.testimonials)
    }
  }, [global.testimonials, isDirty])

  useEffect(() => {
    setSectionDirty('testimonials', isDirty)
    return () => setSectionDirty('testimonials', false)
  }, [isDirty, setSectionDirty])

  const handleFieldChange = (field, value) => {
    setTestimonialsData(prev => ({ ...prev, [field]: value }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleUpdateCards = (updatedCards) => {
    setTestimonialsData(prev => ({ ...prev, cards: updatedCards }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await saveGlobal('testimonials', testimonialsData)
      if (res?.data !== undefined) setTestimonialsData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Testimonials saved.')
    } catch (err) {
      setSaveError(err.message || 'Failed to save Testimonials.')
      toast.error(err.message || 'Failed to save Testimonials.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Testimonials?',
      message: 'Restore default Testimonials cards and overwrite current saved data?',
      confirmLabel: 'Reset Defaults',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await resetGlobal('testimonials')
      if (res?.data !== undefined) setTestimonialsData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Testimonials reset to defaults.')
    } catch (err) {
      setSaveError(err.message || 'Failed to reset Testimonials.')
      toast.error(err.message || 'Failed to reset Testimonials.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 pb-28">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <MessageSquareQuote className="h-5 w-5 text-brand-greenDeep" />
            Testimonials Editor
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Manage student, parent, or alumni testimonial cards displayed on the homepage.
          </p>
        </div>
      </div>

      {/* Header Summary Card */}
      <SectionSummaryCard
        title="Section Header"
        subtitle="Displayed above testimonial cards on the homepage."
        icon={MessageSquareQuote}
        actionLabel="Edit Header"
        onEdit={() => {
          setHeaderDraft({
            sectionLabel: testimonialsData?.sectionLabel || '',
            sectionTitle: testimonialsData?.sectionTitle || '',
          })
          setIsHeaderModalOpen(true)
        }}
        fields={[
          { label: 'Section Label', value: testimonialsData?.sectionLabel },
          { label: 'Section Title', value: testimonialsData?.sectionTitle },
        ]}
      />

      <AdminModal
        isOpen={isHeaderModalOpen && headerDraft !== null}
        onClose={() => setIsHeaderModalOpen(false)}
        isDirty={
          Boolean(headerDraft) &&
          (headerDraft.sectionLabel !== (testimonialsData?.sectionLabel || '') ||
            headerDraft.sectionTitle !== (testimonialsData?.sectionTitle || ''))
        }
        title="Edit Testimonials Section Header"
        size="md"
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
                setTestimonialsData((prev) => ({ ...prev, ...headerDraft }))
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
        )}
      </AdminModal>

      {/* Cards Repeater */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
        <CardRepeater
          items={testimonialsData?.cards || []}
          onUpdate={handleUpdateCards}
          itemName="Testimonial Card"
          newItemTemplate={{ quote: 'New testimonial quote content...', name: 'Author Name', role: 'Parent of Class V Student', initials: 'AN' }}
          renderItemForm={(item, index, updateField) => (
            <div className="space-y-4">
              <FieldEditor
                label="Quote Content"
                type="textarea"
                value={item.quote}
                onChange={(val) => updateField('quote', val)}
                placeholder="Write the quote text here..."
                rows={3}
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldEditor
                  label="Author Name"
                  value={item.name}
                  onChange={(val) => updateField('name', val)}
                  placeholder="e.g. Dr. Rajesh Sen"
                />
                <FieldEditor
                  label="Author Role / Subtitle"
                  value={item.role}
                  onChange={(val) => updateField('role', val)}
                  placeholder="e.g. Alumni (2018 Batch)"
                />
                <FieldEditor
                  label="Initials Avatar"
                  value={item.initials}
                  onChange={(val) => updateField('initials', val)}
                  placeholder="e.g. RS"
                  description="2-letter thumbnail representation"
                />
              </div>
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
