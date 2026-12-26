import React, { useState, useEffect } from 'react'
import { useSiteData } from '../../hooks/useSiteData'
import FieldEditor from '../components/FieldEditor'
import CardRepeater from '../components/CardRepeater'
import ImageUrlPicker from '../components/ImageUrlPicker'
import SaveBar from '../components/SaveBar'
import AdminModal from '../components/AdminModal'
import SectionSummaryCard from '../components/SectionSummaryCard'
import { Handshake, Film } from 'lucide-react'
import { useFeedback } from '../context/FeedbackContext'

export default function ParentPartnersEditor() {
  const { toast, confirm } = useFeedback()
  const { global, saveGlobal, resetGlobal, setSectionDirty, lastSavedMap } = useSiteData()
  const [parentData, setParentData] = useState(global.parentPartners)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(lastSavedMap?.['global:parentPartners'] || null)
  const [isIntroModalOpen, setIsIntroModalOpen] = useState(false)
  const [introDraft, setIntroDraft] = useState(null)

  useEffect(() => {
    if (!isDirty) {
      setParentData(global.parentPartners)
    }
  }, [global.parentPartners, isDirty])

  useEffect(() => {
    setSectionDirty('parentPartners', isDirty)
    return () => setSectionDirty('parentPartners', false)
  }, [isDirty, setSectionDirty])

  const handleFieldChange = (field, value) => {
    setParentData(prev => ({ ...prev, [field]: value }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleUpdatePlaylist = (updatedPlaylist) => {
    setParentData(prev => ({ ...prev, playlist: updatedPlaylist }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleUpdateInitiatives = (updatedInits) => {
    setParentData(prev => ({ ...prev, initiatives: updatedInits }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await saveGlobal('parentPartners', parentData)
      if (res?.data !== undefined) setParentData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Parents as Partners saved.')
    } catch (err) {
      setSaveError(err.message || 'Failed to save Parent Partners.')
      toast.error(err.message || 'Failed to save Parent Partners.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Parents as Partners?',
      message: 'Restore default Parents as Partners content and overwrite current saved data?',
      confirmLabel: 'Reset Defaults',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await resetGlobal('parentPartners')
      if (res?.data !== undefined) setParentData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Parents as Partners reset to defaults.')
    } catch (err) {
      setSaveError(err.message || 'Failed to reset Parent Partners.')
      toast.error(err.message || 'Failed to reset Parent Partners.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 pb-28">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Handshake className="h-5 w-5 text-brand-greenDeep" />
            Parents as Partners Editor
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Manage page introductions, video playlists, and parent-school initiatives.
          </p>
        </div>
      </div>

      {/* Hero Header Summary Card */}
      <SectionSummaryCard
        title="Intro Content"
        subtitle="Displayed at the top of the Parents as Partners page."
        icon={Handshake}
        actionLabel="Edit Intro"
        onEdit={() => {
          setIntroDraft({
            heroTitle: parentData?.heroTitle || '',
            heroSubtitle: parentData?.heroSubtitle || '',
          })
          setIsIntroModalOpen(true)
        }}
        fields={[
          { label: 'Hero Title', value: parentData?.heroTitle, full: true },
          { label: 'Subtitle', value: parentData?.heroSubtitle, full: true },
        ]}
      />

      <AdminModal
        isOpen={isIntroModalOpen && introDraft !== null}
        onClose={() => setIsIntroModalOpen(false)}
        isDirty={
          Boolean(introDraft) &&
          (introDraft.heroTitle !== (parentData?.heroTitle || '') ||
            introDraft.heroSubtitle !== (parentData?.heroSubtitle || ''))
        }
        title="Edit Parents as Partners Intro"
        size="md"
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
                setParentData((prev) => ({ ...prev, ...introDraft }))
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
            />
            <FieldEditor
              label="Hero Subtitle / Description"
              type="textarea"
              rows={4}
              value={introDraft.heroSubtitle}
              onChange={(val) => setIntroDraft((p) => ({ ...p, heroSubtitle: val }))}
            />
          </div>
        )}
      </AdminModal>

      {/* Video Playlist */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
        <CardRepeater
          items={parentData?.playlist || []}
          onUpdate={handleUpdatePlaylist}
          title="Video Gallery Playlist"
          itemName="Video Entry"
          newItemTemplate={{ title: 'New Video Title', filename: '/video.mp4', desc: 'Short video description...' }}
          renderItemForm={(item, index, updateField) => (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FieldEditor
                  label="Video Display Title"
                  value={item.title}
                  onChange={(val) => updateField('title', val)}
                  placeholder="e.g. Cambridge Day Celebration"
                />
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-brand-charcoal tracking-wider uppercase flex items-center gap-1.5">
                    <Film className="h-3.5 w-3.5 text-brand-greenDeep" />
                    Video Filename/URL
                  </label>
                  <input
                    type="text"
                    value={item.filename || ''}
                    onChange={(e) => updateField('filename', e.target.value)}
                    placeholder="e.g. /Cambridge Day.mp4"
                    className="w-full bg-white text-brand-charcoal border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-brand-greenDeep focus:ring-2 focus:ring-brand-greenDeep/10 transition-all placeholder:text-brand-muted/70"
                  />
                  <span className="text-[10px] text-brand-muted">Relative name in public folder starting with /</span>
                </div>
              </div>
              <FieldEditor
                label="Video Description"
                type="textarea"
                value={item.desc}
                onChange={(val) => updateField('desc', val)}
                placeholder="Brief description of video..."
                rows={2}
              />
            </div>
          )}
        />
      </div>

      {/* Initiatives */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
        <CardRepeater
          items={parentData?.initiatives || []}
          onUpdate={handleUpdateInitiatives}
          title="Parent-School Initiatives"
          itemName="Initiative"
          newItemTemplate={{ title: 'New Initiative', icon: 'Calendar', desc: 'Initiative details description...', img: '/media/7C1A1951-Enhanced-NR.webp', caption: 'Image caption info...' }}
          renderItemForm={(item, index, updateField) => (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldEditor
                  label="Initiative Title"
                  value={item.title}
                  onChange={(val) => updateField('title', val)}
                  placeholder="e.g. Meet & Greet Sessions"
                />
                <FieldEditor
                  label="Icon Name"
                  value={item.icon || 'Calendar'}
                  onChange={(val) => updateField('icon', val)}
                  placeholder="e.g. Calendar, Heart, Users"
                  description="Lucide icon string"
                />
                <ImageUrlPicker
                  label="Initiative Photo URL"
                  value={item.img}
                  onChange={(val) => updateField('img', val)}
                  description="Photo representing the initiative"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FieldEditor
                  label="Initiative Details Description"
                  type="textarea"
                  value={item.desc}
                  onChange={(val) => updateField('desc', val)}
                  placeholder="Write long description of initiative..."
                  rows={4}
                />
                <FieldEditor
                  label="Photo Caption Text"
                  type="textarea"
                  value={item.caption}
                  onChange={(val) => updateField('caption', val)}
                  placeholder="Write caption explaining the photo..."
                  rows={4}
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
