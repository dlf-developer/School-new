'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Award, Plus, Trash2, Edit3, Save, CheckCircle2, AlertCircle } from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'
import ImageUrlPicker from '../components/ImageUrlPicker'
import AdminModal from '../components/AdminModal'
import { useFeedback } from '../context/FeedbackContext'

export default function AchievementsEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const userScope = currentUser?.schoolScope || 'all'
  const isScoped =
    currentUser?.role !== 'superadmin' &&
    ['dlf-sahibabad', 'dlf-greater-noida'].includes(userScope)

  const [schoolId, setSchoolId] = useState(isScoped ? userScope : 'dlf-sahibabad')
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [status, setStatus] = useState({ type: '', text: '' })

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formError, setFormError] = useState('')
  const [formState, setFormState] = useState({
    category: 'Innovation & Science',
    title: '',
    caption: '',
    image: '',
    year: '2025-26',
    order: 0,
  })
  const [isSaving, setIsSaving] = useState(false)

  const fetchItems = useCallback(async () => {
    try {
      setIsLoading(true)
      const res = await fetch(`/api/achievements?schoolId=${schoolId}`, { cache: 'no-store' })
      const json = await res.json()
      if (res.ok) setItems(json.achievements || [])
    } catch {
      setStatus({ type: 'error', text: 'Failed to load achievements.' })
    } finally {
      setIsLoading(false)
    }
  }, [schoolId])

  useEffect(() => {
    fetchItems()
  }, [fetchItems])

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingId(null)
    setFormError('')
  }

  const openAddModal = () => {
    setEditingId(null)
    setFormError('')
    setFormState({
      category:
        schoolId === 'dlf-greater-noida'
          ? 'School Accolades & Awards'
          : 'Innovation & Science',
      title: '',
      caption: '',
      image: '',
      year: '2025-26',
      order: items.length,
    })
    setIsModalOpen(true)
  }

  const openEditModal = (item) => {
    setEditingId(item.id)
    setFormError('')
    setFormState({
      category: item.category || '',
      title: item.title || '',
      caption: item.caption || '',
      image: item.image || '',
      year: item.year || '',
      order: item.order || 0,
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()
    if (!formState.category.trim() || !formState.caption.trim() || !formState.image.trim()) {
      setFormError('Category, caption, and image are required.')
      return
    }

    try {
      setIsSaving(true)
      setFormError('')
      setStatus({ type: '', text: '' })

      const url = editingId ? `/api/achievements/${editingId}` : '/api/achievements'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolId, ...formState }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to save achievement')

      const msg = editingId ? 'Achievement updated.' : 'Achievement added to database.'
      setStatus({ type: 'success', text: msg })
      toast.success(msg)
      closeModal()
      await fetchItems()
    } catch (err) {
      setFormError(err.message)
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (item) => {
    const ok = await confirm({
      title: 'Delete Achievement?',
      message: `Do you want to delete "${item.title || item.caption?.slice(0, 60)}" from MongoDB?`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      tone: 'danger',
    })
    if (!ok) return
    try {
      const res = await fetch(`/api/achievements/${item.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      setStatus({ type: 'success', text: 'Achievement removed.' })
      toast.success('Achievement removed.')
      if (editingId === item.id) closeModal()
      await fetchItems()
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
      toast.error(err.message)
    }
  }

  const schoolOptions = [
    { value: 'dlf-sahibabad', label: 'DLF Public School, Sahibabad' },
    { value: 'dlf-greater-noida', label: 'DLF World School, Greater Noida' },
  ].filter((opt) => !isScoped || opt.value === userScope)

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-greenDeep/8 rounded-xl border border-brand-greenDeep/15">
            <Award className="h-5 w-5 text-brand-greenDeep" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-brand-charcoal tracking-wide">
              School Achievements &amp; Accolades
            </h2>
            <p className="text-xs text-brand-muted mt-0.5">
              Browse, add, edit, and remove branch-isolated awards, trophies, and photos.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[230px]">
            <CustomSelect value={schoolId} onChange={setSchoolId} options={schoolOptions} disabled={isScoped} />
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4 text-brand-goldlight" />
            Add Achievement
          </button>
        </div>
      </div>

      {status.text && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
            status.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {status.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{status.text}</span>
        </div>
      )}

      {isLoading ? (
        <p className="text-xs text-brand-muted text-center py-8">Loading achievements...</p>
      ) : items.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-gray-300 rounded-2xl bg-white space-y-3">
          <p className="text-xs text-brand-muted">No achievements stored yet for this branch.</p>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add First Achievement
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-video bg-brand-bg overflow-hidden">
                <img src={item.image} alt={item.caption} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-brand-greenDeep/10 text-brand-greenDeep border border-brand-greenDeep/20 uppercase font-bold">
                    {item.category}
                  </span>
                  <p className="text-xs text-brand-charcoal/90 mt-2 line-clamp-3">{item.caption}</p>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/40 hover:bg-brand-greenDeep/5 transition-colors cursor-pointer"
                    title="Edit"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="p-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Achievement Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit Achievement' : 'Add New Achievement'}
        subtitle="Changes save directly to MongoDB for the selected branch."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5 text-brand-goldlight" />
              {isSaving ? 'Saving...' : editingId ? 'Update Achievement' : 'Save Achievement'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FieldEditor
              label="Category"
              value={formState.category}
              onChange={(val) => setFormState((prev) => ({ ...prev, category: val }))}
              placeholder="e.g. Innovation & Science"
            />
            <FieldEditor
              label="Year"
              value={formState.year}
              onChange={(val) => setFormState((prev) => ({ ...prev, year: val }))}
              placeholder="2025-26"
            />
            <FieldEditor
              label="Order"
              type="number"
              value={formState.order}
              onChange={(val) => setFormState((prev) => ({ ...prev, order: val }))}
            />
          </div>

          <FieldEditor
            label="Caption / Description"
            type="textarea"
            rows={3}
            value={formState.caption}
            onChange={(val) => setFormState((prev) => ({ ...prev, caption: val }))}
            placeholder="Describe the achievement..."
          />

          <ImageUrlPicker
            label="Achievement Image"
            value={formState.image}
            onChange={(val) => setFormState((prev) => ({ ...prev, image: val }))}
            scope={schoolId}
          />
        </form>
      </AdminModal>
    </div>
  )
}
