import React, { useState, useEffect } from 'react'
import { useSiteData } from '../../hooks/useSiteData'
import FieldEditor from '../components/FieldEditor'
import CardRepeater from '../components/CardRepeater'
import ImageUrlPicker from '../components/ImageUrlPicker'
import SaveBar from '../components/SaveBar'
import AdminModal from '../components/AdminModal'
import SectionSummaryCard from '../components/SectionSummaryCard'
import { Trophy } from 'lucide-react'
import { useFeedback } from '../context/FeedbackContext'

export default function AwardsEditor() {
  const { toast, confirm } = useFeedback()
  const { global, saveGlobal, resetGlobal, setSectionDirty, lastSavedMap } = useSiteData()
  const [awardsData, setAwardsData] = useState(global.awards)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(lastSavedMap?.['global:awards'] || null)
  const [isIntroModalOpen, setIsIntroModalOpen] = useState(false)
  const [introDraft, setIntroDraft] = useState(null)

  useEffect(() => {
    if (!isDirty) {
      setAwardsData(global.awards)
    }
  }, [global.awards, isDirty])

  useEffect(() => {
    setSectionDirty('awards', isDirty)
    return () => setSectionDirty('awards', false)
  }, [isDirty, setSectionDirty])

  const handleFieldChange = (field, value) => {
    setAwardsData(prev => ({ ...prev, [field]: value }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleUpdateHallOfFame = (updatedHof) => {
    setAwardsData(prev => ({ ...prev, hallOfFame: updatedHof }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleUpdateTimeline = (updatedTimeline) => {
    setAwardsData(prev => ({ ...prev, timeline: updatedTimeline }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await saveGlobal('awards', awardsData)
      if (res?.data !== undefined) setAwardsData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Awards & Recognitions saved.')
    } catch (err) {
      setSaveError(err.message || 'Failed to save Awards & Recognitions.')
      toast.error(err.message || 'Failed to save Awards & Recognitions.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Awards & Recognitions?',
      message: 'Restore default Awards & Recognitions content and overwrite current saved data?',
      confirmLabel: 'Reset Defaults',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await resetGlobal('awards')
      if (res?.data !== undefined) setAwardsData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Awards & Recognitions reset to defaults.')
    } catch (err) {
      setSaveError(err.message || 'Failed to reset Awards & Recognitions.')
      toast.error(err.message || 'Failed to reset Awards & Recognitions.')
    } finally {
      setIsSaving(false)
    }
  }

  // Get current categories as selector options (excluding 'All')
  const categoriesList = awardsData?.categories || []
  const catOptions = categoriesList
    .filter(cat => cat !== 'All')
    .map(cat => ({ label: cat, value: cat }))

  return (
    <div className="space-y-6 pb-28">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Trophy className="h-5 w-5 text-brand-greenDeep" />
            Awards & Legacy Editor
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Manage page introductions, the primary Hall of Fame cards, and the historic awards timeline list.
          </p>
        </div>
      </div>

      {/* Hero Header Summary Card */}
      <SectionSummaryCard
        title="Intro Details & Categories"
        subtitle="Heading, description, and filter categories for the Awards timeline."
        icon={Trophy}
        actionLabel="Edit Intro"
        onEdit={() => {
          setIntroDraft({
            heroTitle: awardsData?.heroTitle || '',
            heroSubtitle: awardsData?.heroSubtitle || '',
            categoriesText: categoriesList.join(', '),
          })
          setIsIntroModalOpen(true)
        }}
        fields={[
          { label: 'Hero Title', value: awardsData?.heroTitle },
          { label: 'Categories', value: categoriesList.join(', ') },
          { label: 'Subtitle', value: awardsData?.heroSubtitle, full: true },
        ]}
      />

      <AdminModal
        isOpen={isIntroModalOpen && introDraft !== null}
        onClose={() => setIsIntroModalOpen(false)}
        isDirty={
          Boolean(introDraft) &&
          (introDraft.heroTitle !== (awardsData?.heroTitle || '') ||
            introDraft.heroSubtitle !== (awardsData?.heroSubtitle || '') ||
            introDraft.categoriesText !== categoriesList.join(', '))
        }
        title="Edit Awards Intro Details"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsIntroModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const list = String(introDraft.categoriesText || '')
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
                if (!list.includes('All')) list.unshift('All')
                setAwardsData((prev) => ({
                  ...prev,
                  heroTitle: introDraft.heroTitle,
                  heroSubtitle: introDraft.heroSubtitle,
                  categories: list,
                }))
                setIsDirty(true)
                setSaveError('')
                setIsIntroModalOpen(false)
              }}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              Apply Changes
            </button>
          </>
        }
      >
        {introDraft && (
          <div className="space-y-4">
            <FieldEditor
              label="Hero Title"
              value={introDraft.heroTitle}
              onChange={(val) => setIntroDraft((p) => ({ ...p, heroTitle: val }))}
              placeholder="e.g. School Awards & Recognition"
            />
            <FieldEditor
              label="Awards Categories (Comma Separated)"
              value={introDraft.categoriesText}
              onChange={(val) => setIntroDraft((p) => ({ ...p, categoriesText: val }))}
              placeholder="All, Ranking, Academic, Sustainability..."
            />
            <FieldEditor
              label="Hero Subtitle / Description"
              type="textarea"
              value={introDraft.heroSubtitle}
              onChange={(val) => setIntroDraft((p) => ({ ...p, heroSubtitle: val }))}
              rows={3}
            />
          </div>
        )}
      </AdminModal>

      {/* Hall of Fame Featured Awards */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
        <CardRepeater
          items={awardsData?.hallOfFame || []}
          onUpdate={handleUpdateHallOfFame}
          title="Hall of Fame Featured Cards"
          itemName="Hall of Fame Card"
          newItemTemplate={{ title: 'Award Title', by: 'Awarding Body', img: '/media/RIDS.webp', year: '2025-26', desc: 'Brief description details of the achievement...' }}
          renderItemForm={(item, index, updateField) => (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldEditor
                  label="Award Title Name"
                  value={item.title}
                  onChange={(val) => updateField('title', val)}
                  placeholder="e.g. Wipro Earthian Sustainability Award"
                />
                <FieldEditor
                  label="Awarding Organization"
                  value={item.by}
                  onChange={(val) => updateField('by', val)}
                  placeholder="e.g. Wipro Foundation / CSE"
                />
                <FieldEditor
                  label="Award Year"
                  value={item.year}
                  onChange={(val) => updateField('year', val)}
                  placeholder="e.g. 2025-26"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ImageUrlPicker
                  label="Award Certificate/Photo URL"
                  value={item.img}
                  onChange={(val) => updateField('img', val)}
                  description="Upload file path or enter web image URL"
                />
                <FieldEditor
                  label="Award Short Summary"
                  type="textarea"
                  value={item.desc}
                  onChange={(val) => updateField('desc', val)}
                  placeholder="Write a brief overview of why this award is significant..."
                  rows={4}
                />
              </div>
            </div>
          )}
        />
      </div>

      {/* Historic Timeline List */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
        <CardRepeater
          items={awardsData?.timeline || []}
          onUpdate={handleUpdateTimeline}
          title="Historic Timeline Database"
          itemName="Timeline Award Row"
          newItemTemplate={{ year: '2025-26', award: 'Award title...', by: 'Awarding organization...', cat: 'Academic', img: '' }}
          renderItemForm={(item, index, updateField) => (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <FieldEditor
                  label="Timeline Year"
                  value={item.year}
                  onChange={(val) => updateField('year', val)}
                  placeholder="e.g. 2025-26"
                  className="md:col-span-1"
                />
                <FieldEditor
                  label="Award Title"
                  value={item.award}
                  onChange={(val) => updateField('award', val)}
                  placeholder="e.g. ET Tech X School Excellence Award"
                  className="md:col-span-2"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:col-span-1">
                  <FieldEditor
                    label="Presented By"
                    value={item.by}
                    onChange={(val) => updateField('by', val)}
                    placeholder="e.g. Brainfeed"
                  />
                  <FieldEditor
                    label="Filter Category"
                    type="select"
                    options={catOptions}
                    value={item.cat}
                    onChange={(val) => updateField('cat', val)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ImageUrlPicker
                  label="Timeline Item Image (Optional)"
                  value={item.img || ''}
                  onChange={(val) => updateField('img', val)}
                  description="Image associated with this year group's accolades (optional, will show in a circular frame)"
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
