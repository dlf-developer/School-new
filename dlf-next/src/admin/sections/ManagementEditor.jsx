import React, { useState, useEffect } from 'react'
import { useSiteData } from '../../hooks/useSiteData'
import FieldEditor from '../components/FieldEditor'
import CardRepeater from '../components/CardRepeater'
import SaveBar from '../components/SaveBar'
import { Users2, AlertCircle } from 'lucide-react'
import { useFeedback } from '../context/FeedbackContext'

export default function ManagementEditor() {
  const { toast, confirm } = useFeedback()
  const { global, saveGlobal, resetGlobal, setSectionDirty, lastSavedMap } = useSiteData()
  const [managementData, setManagementData] = useState(global.management)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(lastSavedMap?.['global:management'] || null)

  useEffect(() => {
    if (!isDirty) {
      setManagementData(global.management)
    }
  }, [global.management, isDirty])

  useEffect(() => {
    setSectionDirty('management', isDirty)
    return () => setSectionDirty('management', false)
  }, [isDirty, setSectionDirty])

  const handleUpdateLeaders = (updatedLeaders) => {
    setManagementData(prev => ({ ...prev, leaders: updatedLeaders }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await saveGlobal('management', managementData)
      if (res?.data !== undefined) setManagementData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Management Team saved.')
    } catch (err) {
      setSaveError(err.message || 'Failed to save Management Team.')
      toast.error(err.message || 'Failed to save Management Team.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Management Team?',
      message: 'Restore default Management Team profiles and overwrite current saved data?',
      confirmLabel: 'Reset Defaults',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await resetGlobal('management')
      if (res?.data !== undefined) setManagementData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Management Team reset to defaults.')
    } catch (err) {
      setSaveError(err.message || 'Failed to reset Management Team.')
      toast.error(err.message || 'Failed to reset Management Team.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 pb-28">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Users2 className="h-5 w-5 text-brand-greenDeep" />
            Management Team Editor
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Edit the profiles, bio statements, and highlight accolades for the school's leadership team.
          </p>
        </div>
      </div>

      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-6">
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-4 text-xs flex gap-2">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <p className="font-semibold mb-1">Highlights Guidelines</p>
            <p>Input each leader's accomplishments and key accolades **one per line**. These will display as key bullets in their dashboard profile.</p>
          </div>
        </div>

        <CardRepeater
          items={managementData?.leaders || []}
          onUpdate={handleUpdateLeaders}
          itemName="Leader Profile"
          newItemTemplate={{ name: 'Leader Name', role: 'Executive Member', badge: 'Leadership', bio: 'Bio statement...', highlights: ['First accomplishment', 'Second key milestone'], icon: 'Brain' }}
          renderItemForm={(item, index, updateField) => (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <FieldEditor
                  label="Leader Name"
                  value={item.name}
                  onChange={(val) => updateField('name', val)}
                  placeholder="e.g. Executive Director"
                  className="md:col-span-1"
                />
                <FieldEditor
                  label="Official Designation"
                  value={item.role}
                  onChange={(val) => updateField('role', val)}
                  placeholder="e.g. Executive Director"
                  className="md:col-span-1"
                />
                <FieldEditor
                  label="Context Badge"
                  value={item.badge}
                  onChange={(val) => updateField('badge', val)}
                  placeholder="e.g. Founder, Chairperson"
                  description="Top badge text label"
                  className="md:col-span-1"
                />
                <FieldEditor
                  label="Design Icon Name"
                  value={item.icon}
                  onChange={(val) => updateField('icon', val)}
                  placeholder="e.g. Brain, Award, Shield"
                  description="Lucide icon string"
                  className="md:col-span-1"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FieldEditor
                  label="Bio Statement (Long Text)"
                  type="textarea"
                  value={item.bio}
                  onChange={(val) => updateField('bio', val)}
                  placeholder="Enter detailed leadership profile bio..."
                  rows={6}
                />
                <FieldEditor
                  label="Key Highlights (One per line)"
                  type="textarea"
                  value={Array.isArray(item.highlights) ? item.highlights.join('\n') : ''}
                  onChange={(val) => {
                    const lines = val.split('\n').filter(line => line.trim() !== '')
                    updateField('highlights', lines)
                  }}
                  placeholder="e.g.&#10;Recieved National Award 2024&#10;30+ Years Experience in Education"
                  description="Accomplishment bullet points"
                  rows={6}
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
