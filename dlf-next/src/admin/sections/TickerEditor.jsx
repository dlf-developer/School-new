import React, { useState, useEffect } from 'react'
import { useSiteData } from '../../hooks/useSiteData'
import FieldEditor from '../components/FieldEditor'
import CardRepeater from '../components/CardRepeater'
import SaveBar from '../components/SaveBar'
import { Megaphone, AlertCircle } from 'lucide-react'
import { useFeedback } from '../context/FeedbackContext'

export default function TickerEditor() {
  const { toast, confirm } = useFeedback()
  const { global, saveGlobal, resetGlobal, setSectionDirty, lastSavedMap } = useSiteData()
  const [tickerData, setTickerData] = useState(global.ticker)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(lastSavedMap?.['global:ticker'] || null)

  // Sync state if global data changes
  useEffect(() => {
    if (!isDirty) {
      setTickerData(global.ticker)
    }
  }, [global.ticker, isDirty])

  useEffect(() => {
    setSectionDirty('ticker', isDirty)
    return () => setSectionDirty('ticker', false)
  }, [isDirty, setSectionDirty])

  const handleUpdateItems = (updatedItems) => {
    setTickerData(prev => ({ ...prev, items: updatedItems }))
    setIsDirty(true)
    setSaveError('')
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await saveGlobal('ticker', tickerData)
      if (res?.data !== undefined) setTickerData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Marquee Ticker saved.')
    } catch (err) {
      setSaveError(err.message || 'Failed to save Marquee Ticker.')
      toast.error(err.message || 'Failed to save Marquee Ticker.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Marquee Ticker?',
      message: 'Restore default Marquee Ticker items and overwrite current saved data?',
      confirmLabel: 'Reset Defaults',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await resetGlobal('ticker')
      if (res?.data !== undefined) setTickerData(res.data)
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success('Marquee Ticker reset to defaults.')
    } catch (err) {
      setSaveError(err.message || 'Failed to reset Marquee Ticker.')
      toast.error(err.message || 'Failed to reset Marquee Ticker.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 pb-28">
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-brand-greenDeep" />
            Announcement Ticker Editor
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Manage the scrolling marquee text items displayed at the top of school portal pages.
          </p>
        </div>
      </div>

      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-6">
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-4 text-xs flex gap-2">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <p className="font-semibold mb-1">How it Displays</p>
            <p>The items scroll continuously in a loop. You can use standard Lucide icon names like <code className="text-brand-greenDeep bg-white border border-amber-200 px-1.5 py-0.5 rounded font-mono">Award</code>, <code className="text-brand-greenDeep bg-white border border-amber-200 px-1.5 py-0.5 rounded font-mono">Brain</code>, or <code className="text-brand-greenDeep bg-white border border-amber-200 px-1.5 py-0.5 rounded font-mono">Globe</code>.</p>
          </div>
        </div>

        <CardRepeater
          items={tickerData?.items || []}
          onUpdate={handleUpdateItems}
          itemName="Ticker Item"
          newItemTemplate={{ icon: 'Award', text: 'New achievement announced!' }}
          renderItemForm={(item, index, updateField) => (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <FieldEditor
                label="Icon Name"
                value={item.icon}
                onChange={(val) => updateField('icon', val)}
                placeholder="e.g. Award, Leaf, Star"
                description="Lucide icon name string"
                className="md:col-span-1"
              />
              <FieldEditor
                label="Ticker Text"
                value={item.text}
                onChange={(val) => updateField('text', val)}
                placeholder="Enter alert or announcement text..."
                description="Message text scrolling in marquee"
                className="md:col-span-3"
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
