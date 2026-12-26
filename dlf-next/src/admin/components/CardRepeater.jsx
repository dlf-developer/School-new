'use client'

import React, { useState, useMemo } from 'react'
import { Plus, Trash2, ArrowUp, ArrowDown, Edit3 } from 'lucide-react'
import AdminModal from './AdminModal'
import { useFeedback } from '../context/FeedbackContext'

function defaultSummary(item) {
  if (!item || typeof item !== 'object') return ''
  return (
    item.title ||
    item.name ||
    item.label ||
    item.award ||
    item.speaker ||
    item.stream ||
    item.stage ||
    item.text ||
    item.quote ||
    item.caption ||
    item.url ||
    ''
  )
}

function defaultMeta(item) {
  if (!item || typeof item !== 'object') return ''
  if (item.role) return item.role
  if (item.source) return item.source
  if (item.badge) return item.badge
  if (item.tag) return item.tag
  if (item.year) return item.year
  if (item.score) return item.score
  if (item.value && item.label) return item.value
  if (item.desc) return item.desc
  return ''
}

function getPreviewThumb(item) {
  if (!item || typeof item !== 'object') return ''
  const candidate = item.thumbnail || item.image || item.src || ''
  if (typeof candidate === 'string' && candidate.trim()) {
    if (/\.(webp|avif|png|jpe?g|gif|svg)(\?|$)/i.test(candidate) || candidate.startsWith('/api/media/file/') || candidate.startsWith('data:image/')) {
      return candidate
    }
  }
  if (
    typeof item.url === 'string' &&
    (/\.(webp|avif|png|jpe?g|gif|svg)(\?|$)/i.test(item.url) || item.url.startsWith('data:image/'))
  ) {
    return item.url
  }
  return ''
}

function getRowKey(item, index) {
  if (item && item.id !== undefined && item.id !== null && item.id !== '') {
    return String(item.id)
  }
  return `idx-${index}`
}

function cloneValue(val) {
  try {
    return JSON.parse(JSON.stringify(val))
  } catch {
    return Array.isArray(val) ? [...val] : { ...(val || {}) }
  }
}

export default function CardRepeater({
  items = [],
  onUpdate,
  renderItemForm,
  newItemTemplate = {},
  title = '',
  itemName = 'Item',
  getItemSummary,
  getItemMeta,
  modalSize = 'lg',
}) {
  const feedback = useFeedback()
  const confirmFn = feedback?.confirm

  // null = closed, 'new' = adding, number = editing row index
  const [modalIndex, setModalIndex] = useState(null)
  const [draftItem, setDraftItem] = useState(null)
  const [baselineSnapshot, setBaselineSnapshot] = useState('')

  const isDraftDirty = useMemo(() => {
    if (!draftItem) return false
    try {
      return JSON.stringify(draftItem) !== baselineSnapshot
    } catch {
      return false
    }
  }, [draftItem, baselineSnapshot])

  const openAddModal = () => {
    const newId = `${itemName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const fresh = { ...cloneValue(newItemTemplate), id: newId }
    setDraftItem(fresh)
    setBaselineSnapshot(JSON.stringify(fresh))
    setModalIndex('new')
  }

  const openEditModal = (index) => {
    const cloned = cloneValue(items[index])
    setDraftItem(cloned)
    setBaselineSnapshot(JSON.stringify(cloned))
    setModalIndex(index)
  }

  const closeModal = () => {
    setModalIndex(null)
    setDraftItem(null)
    setBaselineSnapshot('')
  }

  const updateDraftField = (field, value) => {
    setDraftItem((prev) => ({ ...(prev || {}), [field]: value }))
  }

  const handleSaveModal = () => {
    if (!draftItem) return
    if (modalIndex === 'new') {
      onUpdate([...items, draftItem])
    } else if (typeof modalIndex === 'number' && modalIndex >= 0 && modalIndex < items.length) {
      const updated = items.map((item, idx) => (idx === modalIndex ? draftItem : item))
      onUpdate(updated)
    }
    closeModal()
  }

  const handleDeleteItem = async (indexToDelete) => {
    const target = items[indexToDelete]
    const summary = String(
      (getItemSummary ? getItemSummary(target, indexToDelete) : defaultSummary(target)) || ''
    ).trim()

    if (confirmFn) {
      const ok = await confirmFn({
        title: `Delete ${itemName}?`,
        message: summary
          ? `Do you want to delete "${summary}"? Remember to click Save Changes to update the live database.`
          : `Do you want to delete ${itemName} #${indexToDelete + 1}?`,
        confirmLabel: 'Delete',
        cancelLabel: 'Cancel',
        tone: 'danger',
      })
      if (!ok) return
    }

    const updated = items.filter((_, idx) => idx !== indexToDelete)
    onUpdate(updated)
  }

  const handleMoveItem = (index, direction) => {
    if (direction === 'up' && index === 0) return
    if (direction === 'down' && index === items.length - 1) return

    const targetIndex = direction === 'up' ? index - 1 : index + 1
    const updated = [...items]
    const temp = updated[index]
    updated[index] = updated[targetIndex]
    updated[targetIndex] = temp
    onUpdate(updated)
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Header Row with Title + Add Button */}
      <div className="flex flex-wrap justify-between items-center gap-2 pb-2.5 border-b border-gray-200">
        {title ? (
          <h3 className="text-sm font-bold text-brand-greenDeep">
            {title} ({items.length})
          </h3>
        ) : (
          <span className="text-xs font-semibold text-brand-muted">
            {items.length} {itemName}{items.length === 1 ? '' : 's'}
          </span>
        )}
        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 text-xs bg-brand-greenDeep hover:bg-[#22421e] text-white px-3.5 py-2 rounded-xl transition-colors font-semibold cursor-pointer shadow-xs"
          type="button"
        >
          <Plus className="h-3.5 w-3.5 text-brand-goldlight" />
          Add {itemName}
        </button>
      </div>

      {/* Compact List View */}
      {items.length === 0 ? (
        <div className="text-center py-8 text-xs text-brand-muted bg-brand-bg/70 border border-dashed border-gray-300 rounded-2xl">
          No {itemName.toLowerCase()}s added yet. Click &ldquo;Add {itemName}&rdquo; to create one.
        </div>
      ) : (
        <div className="divide-y divide-gray-100 border border-gray-200 rounded-2xl bg-white overflow-hidden">
          {items.map((item, index) => {
            const rowKey = getRowKey(item, index)
            const summary = String(
              (getItemSummary ? getItemSummary(item, index) : defaultSummary(item)) || ''
            ).trim()
            const meta = String(
              (getItemMeta ? getItemMeta(item, index) : defaultMeta(item)) || ''
            ).trim()
            const thumb = getPreviewThumb(item)

            return (
              <div
                key={rowKey}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-brand-bg/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="inline-flex items-center justify-center min-w-[26px] h-6 px-1.5 rounded-lg bg-brand-greenDeep/8 text-brand-greenDeep text-[11px] font-bold shrink-0">
                    {index + 1}
                  </span>
                  {thumb && (
                    <img
                      src={thumb}
                      alt={summary || itemName}
                      className="h-9 w-12 rounded-lg object-cover border border-gray-200 bg-brand-bg shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-brand-charcoal truncate">
                      {summary || `${itemName} #${index + 1}`}
                    </p>
                    {meta && meta !== summary && (
                      <p className="text-[11px] text-brand-muted truncate mt-0.5">{meta}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleMoveItem(index, 'up')}
                    disabled={index === 0}
                    className="p-1.5 rounded-lg text-brand-muted hover:text-brand-greenDeep hover:bg-brand-bg disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    title="Move Up"
                    type="button"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleMoveItem(index, 'down')}
                    disabled={index === items.length - 1}
                    className="p-1.5 rounded-lg text-brand-muted hover:text-brand-greenDeep hover:bg-brand-bg disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    title="Move Down"
                    type="button"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => openEditModal(index)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/40 hover:bg-brand-greenDeep/5 ml-1 cursor-pointer transition-colors"
                    title={`Edit ${itemName}`}
                    type="button"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Edit</span>
                  </button>
                  <button
                    onClick={() => handleDeleteItem(index)}
                    className="p-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 cursor-pointer transition-colors"
                    title={`Delete ${itemName}`}
                    type="button"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add / Edit Modal with Unsaved Draft Protection */}
      <AdminModal
        isOpen={modalIndex !== null && draftItem !== null}
        onClose={closeModal}
        isDirty={isDraftDirty}
        title={
          modalIndex === 'new'
            ? `Add New ${itemName}`
            : `Edit ${itemName} #${(typeof modalIndex === 'number' ? modalIndex : 0) + 1}`
        }
        subtitle="Changes are applied to your draft when you save this modal. Click Save Changes at the bottom of the page to persist to MongoDB."
        size={modalSize}
        footer={
          <>
            <button
              type="button"
              onClick={async () => {
                if (isDraftDirty && confirmFn) {
                  const ok = await confirmFn({
                    title: 'Discard Unsaved Changes?',
                    message: 'You have unsaved edits in this dialog. Close and discard them?',
                    confirmLabel: 'Discard Changes',
                    cancelLabel: 'Keep Editing',
                    tone: 'danger',
                  })
                  if (!ok) return
                }
                closeModal()
              }}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveModal}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              {modalIndex === 'new' ? `Add ${itemName}` : `Update ${itemName}`}
            </button>
          </>
        }
      >
        {draftItem &&
          renderItemForm(
            draftItem,
            typeof modalIndex === 'number' ? modalIndex : items.length,
            updateDraftField
          )}
      </AdminModal>
    </div>
  )
}
