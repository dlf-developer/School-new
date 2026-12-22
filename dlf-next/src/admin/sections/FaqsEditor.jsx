'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  HelpCircle,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Save,
  X,
  Search,
} from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'

export default function FaqsEditor({ currentUser }) {
  const userScope = currentUser?.schoolScope || 'all'
  const isScoped = currentUser?.role !== 'superadmin' && userScope !== 'all'

  const [scope, setScope] = useState(isScoped ? userScope : 'dlf-sahibabad')
  const [category, setCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [faqs, setFaqs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [status, setStatus] = useState({ type: '', text: '' })

  // Create / Edit modal/inline form
  const [editingId, setEditingId] = useState(null)
  const [formState, setFormState] = useState({
    category: 'cambridge',
    question: '',
    answer: '',
    order: 0,
    isActive: true,
  })
  const [isSaving, setIsSaving] = useState(false)

  const fetchFaqs = useCallback(async () => {
    try {
      setIsLoading(true)
      const params = new URLSearchParams({
        scope,
        includeInactive: 'true',
      })
      if (category !== 'all') params.set('category', category)
      const res = await fetch(`/api/faqs?${params.toString()}`, { cache: 'no-store' })
      const json = await res.json()
      if (res.ok) {
        setFaqs(json.faqs || [])
      }
    } catch {
      setStatus({ type: 'error', text: 'Failed to load FAQs from MongoDB.' })
    } finally {
      setIsLoading(false)
    }
  }, [scope, category])

  useEffect(() => {
    fetchFaqs()
  }, [fetchFaqs])

  const resetForm = () => {
    setEditingId(null)
    setFormState({
      category: category === 'all' ? 'cambridge' : category,
      question: '',
      answer: '',
      order: faqs.length,
      isActive: true,
    })
  }

  const startEdit = (faq) => {
    setEditingId(faq.id)
    setFormState({
      category: faq.category || 'general',
      question: faq.question || '',
      answer: faq.answer || '',
      order: faq.order || 0,
      isActive: faq.isActive !== false,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formState.question.trim() || !formState.answer.trim()) {
      setStatus({ type: 'error', text: 'Question and answer are required.' })
      return
    }

    try {
      setIsSaving(true)
      setStatus({ type: '', text: '' })

      const url = editingId ? `/api/faqs/${editingId}` : '/api/faqs'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scope,
          ...formState,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to save FAQ')

      setStatus({
        type: 'success',
        text: editingId ? 'FAQ updated in MongoDB.' : 'New FAQ created in MongoDB.',
      })
      resetForm()
      await fetchFaqs()
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this FAQ from MongoDB?')) return
    try {
      const res = await fetch(`/api/faqs/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      setStatus({ type: 'success', text: 'FAQ removed.' })
      if (editingId === id) resetForm()
      await fetchFaqs()
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    }
  }

  const scopeOptions = [
    { value: 'dlf-sahibabad', label: 'DLF Public School, Sahibabad' },
    { value: 'dlf-greater-noida', label: 'DLF World School, Greater Noida' },
    { value: 'master', label: 'Master Group (Shared)' },
  ].filter((opt) => !isScoped || opt.value === userScope)

  const categoryOptions = [
    { value: 'all', label: 'All Categories' },
    { value: 'cambridge', label: 'Cambridge Pathway' },
    { value: 'cbse', label: 'CBSE Pathway' },
    { value: 'admissions', label: 'Admissions' },
    { value: 'counselling', label: 'Counselling' },
    { value: 'general', label: 'General' },
  ]

  const formCategoryOptions = categoryOptions.filter((o) => o.value !== 'all')

  const filteredFaqs = faqs.filter((f) => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-gold/10 rounded-xl border border-brand-gold/20">
            <HelpCircle className="h-5 w-5 text-brand-gold" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">FAQs Manager</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Create, edit, and reorder FAQ questions per school branch and curriculum/admissions section.
            </p>
          </div>
        </div>

        <div className="min-w-[260px]">
          <CustomSelect value={scope} onChange={setScope} options={scopeOptions} disabled={isScoped} />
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

      {/* Create / Edit FAQ Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#0a0a10] border border-gray-800/80 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-gray-800/70 pb-3">
          <h3 className="text-xs font-bold text-brand-gold uppercase tracking-wider flex items-center gap-2">
            {editingId ? <Edit3 className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {editingId ? 'Edit FAQ Entry' : 'Add New FAQ'}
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
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-300 tracking-wider uppercase">
              Category
            </label>
            <CustomSelect
              value={formState.category}
              onChange={(val) => setFormState((prev) => ({ ...prev, category: val }))}
              options={formCategoryOptions}
            />
          </div>
          <FieldEditor
            label="Display Order"
            type="number"
            value={formState.order}
            onChange={(val) => setFormState((prev) => ({ ...prev, order: val }))}
          />
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-300 tracking-wider uppercase">
              Visibility
            </label>
            <CustomSelect
              value={formState.isActive ? 'active' : 'hidden'}
              onChange={(val) => setFormState((prev) => ({ ...prev, isActive: val === 'active' }))}
              options={[
                { value: 'active', label: 'Published (Visible)' },
                { value: 'hidden', label: 'Hidden (Draft)' },
              ]}
            />
          </div>
        </div>

        <FieldEditor
          label="Question"
          value={formState.question}
          onChange={(val) => setFormState((prev) => ({ ...prev, question: val }))}
          placeholder="e.g. Is Cambridge accepted in India?"
        />

        <FieldEditor
          label="Answer"
          type="textarea"
          rows={4}
          value={formState.answer}
          onChange={(val) => setFormState((prev) => ({ ...prev, answer: val }))}
          placeholder="Write a clear, verified answer..."
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-gold to-yellow-600 text-black text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? 'Saving...' : editingId ? 'Update FAQ' : 'Add FAQ'}
          </button>
        </div>
      </form>

      {/* Filter & List */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions or answers..."
              className="w-full bg-[#12121a] border border-gray-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-brand-gold/60"
            />
          </div>
          <CustomSelect value={category} onChange={setCategory} options={categoryOptions} />
        </div>

        {isLoading ? (
          <p className="text-xs text-gray-500 py-8 text-center">Loading FAQs...</p>
        ) : filteredFaqs.length === 0 ? (
          <div className="text-center py-10 border border-gray-800/60 rounded-2xl bg-[#0a0a0f]/50 text-xs text-gray-500">
            No FAQs found for this branch and filter.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredFaqs.map((faq) => (
              <div
                key={faq.id}
                className="bg-[#0a0a10] border border-gray-800/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-brand-gold/15 text-brand-gold border border-brand-gold/30 uppercase font-bold">
                      {faq.category}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-gray-800 text-gray-400 font-semibold">
                      Order: {faq.order}
                    </span>
                    {!faq.isActive && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/15 text-red-300 border border-red-500/30 uppercase font-bold">
                        Hidden
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-semibold text-white">{faq.question}</h4>
                  <p className="text-xs text-gray-400 leading-relaxed">{faq.answer}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(faq)}
                    className="p-2 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-brand-gold hover:border-brand-gold/40 transition-colors"
                    title="Edit FAQ"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(faq.id)}
                    className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors"
                    title="Delete FAQ"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
