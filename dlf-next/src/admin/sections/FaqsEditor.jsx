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
  Search,
} from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'
import AdminModal from '../components/AdminModal'
import { useFeedback } from '../context/FeedbackContext'

export default function FaqsEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const userScope = currentUser?.schoolScope || 'all'
  const isScoped = currentUser?.role !== 'superadmin' && userScope !== 'all'

  const [scope, setScope] = useState(isScoped ? userScope : 'dlf-sahibabad')
  const [category, setCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [faqs, setFaqs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [status, setStatus] = useState({ type: '', text: '' })

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formState, setFormState] = useState({
    category: 'cambridge',
    question: '',
    answer: '',
    order: 0,
    isActive: true,
  })
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState('')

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

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingId(null)
    setFormError('')
  }

  const openAddModal = () => {
    setEditingId(null)
    setFormError('')
    setFormState({
      category: category === 'all' ? 'cambridge' : category,
      question: '',
      answer: '',
      order: faqs.length,
      isActive: true,
    })
    setIsModalOpen(true)
  }

  const openEditModal = (faq) => {
    setEditingId(faq.id)
    setFormError('')
    setFormState({
      category: faq.category || 'general',
      question: faq.question || '',
      answer: faq.answer || '',
      order: faq.order || 0,
      isActive: faq.isActive !== false,
    })
    setIsModalOpen(true)
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()
    if (!formState.question.trim() || !formState.answer.trim()) {
      setFormError('Question and answer are required.')
      return
    }

    try {
      setIsSaving(true)
      setFormError('')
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

      const msg = editingId ? 'FAQ updated in MongoDB.' : 'New FAQ created in MongoDB.'
      setStatus({ type: 'success', text: msg })
      toast.success(msg)
      closeModal()
      await fetchFaqs()
    } catch (err) {
      setFormError(err.message)
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (faq) => {
    const ok = await confirm({
      title: 'Delete FAQ?',
      message: `Do you want to delete "${faq.question}" from MongoDB?`,
      confirmLabel: 'Delete FAQ',
      cancelLabel: 'Cancel',
      tone: 'danger',
    })
    if (!ok) return
    try {
      const res = await fetch(`/api/faqs/${faq.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      setStatus({ type: 'success', text: 'FAQ removed.' })
      toast.success('FAQ removed.')
      if (editingId === faq.id) closeModal()
      await fetchFaqs()
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
      toast.error(err.message)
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
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-greenDeep/8 rounded-xl border border-brand-greenDeep/15">
            <HelpCircle className="h-5 w-5 text-brand-greenDeep" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-brand-charcoal tracking-wide">FAQs Manager</h2>
            <p className="text-xs text-brand-muted mt-0.5">
              Browse, add, edit, and remove FAQ questions per school branch.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[230px]">
            <CustomSelect value={scope} onChange={setScope} options={scopeOptions} disabled={isScoped} />
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4 text-brand-goldlight" />
            Add FAQ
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

      {/* Filter & List */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions or answers..."
              className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-brand-charcoal placeholder:text-brand-muted/70 focus:outline-none focus:border-brand-greenDeep focus:ring-2 focus:ring-brand-greenDeep/10"
            />
          </div>
          <CustomSelect value={category} onChange={setCategory} options={categoryOptions} />
        </div>

        <p className="text-xs text-brand-muted px-1">
          Showing <strong className="text-brand-charcoal">{filteredFaqs.length}</strong> FAQ
          {filteredFaqs.length === 1 ? '' : 's'}
        </p>

        {isLoading ? (
          <p className="text-xs text-brand-muted py-8 text-center">Loading FAQs...</p>
        ) : filteredFaqs.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-gray-300 rounded-2xl bg-white space-y-3">
            <p className="text-xs text-brand-muted">No FAQs found for this branch and filter.</p>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add First FAQ
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredFaqs.map((faq) => (
              <div
                key={faq.id}
                className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-brand-greenDeep/10 text-brand-greenDeep border border-brand-greenDeep/20 uppercase font-bold">
                      {faq.category}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-gray-100 text-brand-muted border border-gray-200 font-semibold">
                      Order: {faq.order}
                    </span>
                    {!faq.isActive && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 uppercase font-bold">
                        Hidden
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-semibold text-brand-charcoal">{faq.question}</h4>
                  <p className="text-xs text-brand-muted leading-relaxed">{faq.answer}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(faq)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/40 hover:bg-brand-greenDeep/5 transition-colors cursor-pointer"
                    title="Edit FAQ"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(faq)}
                    className="p-2 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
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

      {/* Add / Edit FAQ Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit FAQ Entry' : 'Add New FAQ'}
        subtitle="Save publishes this FAQ directly to MongoDB."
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
              {isSaving ? 'Saving...' : editingId ? 'Update FAQ' : 'Add FAQ'}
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
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-brand-charcoal tracking-wider uppercase">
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
              <label className="text-xs font-semibold text-brand-charcoal tracking-wider uppercase">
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
            rows={5}
            value={formState.answer}
            onChange={(val) => setFormState((prev) => ({ ...prev, answer: val }))}
            placeholder="Write a clear, verified answer..."
          />
        </form>
      </AdminModal>
    </div>
  )
}
