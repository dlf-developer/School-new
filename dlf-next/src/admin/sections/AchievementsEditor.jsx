'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Award, Plus, Trash2, Edit3, Save, X, CheckCircle2, AlertCircle } from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'
import ImageUrlPicker from '../components/ImageUrlPicker'

export default function AchievementsEditor({ currentUser }) {
  const userScope = currentUser?.schoolScope || 'all'
  const isScoped = currentUser?.role !== 'superadmin' && ['dlf-sahibabad', 'dlf-greater-noida'].includes(userScope)

  const [schoolId, setSchoolId] = useState(isScoped ? userScope : 'dlf-sahibabad')
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [status, setStatus] = useState({ type: '', text: '' })

  const [editingId, setEditingId] = useState(null)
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

  const resetForm = () => {
    setEditingId(null)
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
  }

  const startEdit = (item) => {
    setEditingId(item.id)
    setFormState({
      category: item.category || '',
      title: item.title || '',
      caption: item.caption || '',
      image: item.image || '',
      year: item.year || '',
      order: item.order || 0,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formState.category.trim() || !formState.caption.trim() || !formState.image.trim()) {
      setStatus({ type: 'error', text: 'Category, caption, and image are required.' })
      return
    }

    try {
      setIsSaving(true)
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

      setStatus({
        type: 'success',
        text: editingId ? 'Achievement updated.' : 'Achievement added to database.',
      })
      resetForm()
      await fetchItems()
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this achievement card?')) return
    try {
      const res = await fetch(`/api/achievements/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      setStatus({ type: 'success', text: 'Achievement removed.' })
      if (editingId === id) resetForm()
      await fetchItems()
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    }
  }

  const schoolOptions = [
    { value: 'dlf-sahibabad', label: 'DLF Public School, Sahibabad' },
    { value: 'dlf-greater-noida', label: 'DLF World School, Greater Noida' },
  ].filter((opt) => !isScoped || opt.value === userScope)

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-gold/10 rounded-xl border border-brand-gold/20">
            <Award className="h-5 w-5 text-brand-gold" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">School Achievements &amp; Accolades</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Manage branch-isolated student awards, trophies, sports victories, and photos.
            </p>
          </div>
        </div>

        <div className="min-w-[260px]">
          <CustomSelect value={schoolId} onChange={setSchoolId} options={schoolOptions} disabled={isScoped} />
        </div>
      </div>

      {status.text && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
            status.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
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

      <form
        onSubmit={handleSubmit}
        className="bg-[#0a0a10] border border-gray-800/80 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-gray-800/70 pb-3">
          <h3 className="text-xs font-bold text-brand-gold uppercase tracking-wider flex items-center gap-2">
            {editingId ? <Edit3 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {editingId ? 'Edit Achievement' : 'Add Achievement'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-gray-400 hover:text-white flex items-center gap-1"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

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

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-gold to-yellow-600 text-black text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? 'Saving...' : editingId ? 'Update Achievement' : 'Save Achievement'}
          </button>
        </div>
      </form>

      {isLoading ? (
        <p className="text-xs text-gray-500 text-center py-8">Loading achievements...</p>
      ) : items.length === 0 ? (
        <div className="text-center py-10 border border-gray-800/60 rounded-2xl bg-[#0a0a0f]/50 text-xs text-gray-500">
          No achievements stored yet for this branch. Run seed or add one above.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-[#0a0a10] border border-gray-800/80 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-video bg-gray-900 overflow-hidden">
                <img src={item.image} alt={item.caption} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-brand-gold/15 text-brand-gold border border-brand-gold/30 uppercase font-bold">
                    {item.category}
                  </span>
                  <p className="text-xs text-gray-300 mt-2 line-clamp-3">{item.caption}</p>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-800/60">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-brand-gold"
                    title="Edit"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20"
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
    </div>
  )
}
