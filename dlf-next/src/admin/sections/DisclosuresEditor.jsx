'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  FileCheck,
  Plus,
  Trash2,
  Edit3,
  Save,
  Upload,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'
import AdminModal from '../components/AdminModal'
import { useFeedback } from '../context/FeedbackContext'

export default function DisclosuresEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const userScope = currentUser?.schoolScope || 'all'
  const isScoped =
    currentUser?.role !== 'superadmin' &&
    ['dlf-sahibabad', 'dlf-greater-noida'].includes(userScope)

  const [schoolId, setSchoolId] = useState(isScoped ? userScope : 'dlf-sahibabad')
  const [docs, setDocs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [status, setStatus] = useState({ type: '', text: '' })

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formError, setFormError] = useState('')
  const [isUploadingPdf, setIsUploadingPdf] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const pdfInputRef = useRef(null)

  const [formState, setFormState] = useState({
    title: '',
    code: '',
    academicYear: '2026-27',
    pdfUrl: '',
    order: 0,
    isPublished: true,
  })

  const fetchDocs = useCallback(async () => {
    try {
      setIsLoading(true)
      const res = await fetch(`/api/disclosures?schoolId=${schoolId}&includeUnpublished=true`, {
        cache: 'no-store',
      })
      const json = await res.json()
      if (res.ok) setDocs(json.documents || [])
    } catch {
      setStatus({ type: 'error', text: 'Failed to load statutory disclosures.' })
    } finally {
      setIsLoading(false)
    }
  }, [schoolId])

  useEffect(() => {
    fetchDocs()
  }, [fetchDocs])

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingId(null)
    setFormError('')
  }

  const openAddModal = () => {
    setEditingId(null)
    setFormError('')
    setFormState({
      title: '',
      code: '',
      academicYear: '2026-27',
      pdfUrl: '',
      order: docs.length,
      isPublished: true,
    })
    setIsModalOpen(true)
  }

  const openEditModal = (doc) => {
    setEditingId(doc.id)
    setFormError('')
    setFormState({
      title: doc.title || '',
      code: doc.code || '',
      academicYear: doc.academicYear || '2026-27',
      pdfUrl: doc.pdfUrl || '',
      order: doc.order || 0,
      isPublished: doc.isPublished !== false,
    })
    setIsModalOpen(true)
  }

  const handleUploadPdf = async (e) => {
    const file = e.target?.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') {
      setFormError('Please select a valid PDF file.')
      return
    }
    try {
      setIsUploadingPdf(true)
      setFormError('')
      const formData = new FormData()
      formData.append('file', file)
      formData.append('scope', schoolId)
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'PDF upload failed')
      setFormState((prev) => ({ ...prev, pdfUrl: json.url }))
      toast.success(`Uploaded ${file.name}. Click Save to attach it.`)
    } catch (err) {
      setFormError(err.message)
      toast.error(err.message)
    } finally {
      setIsUploadingPdf(false)
      if (pdfInputRef.current) pdfInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()
    if (!formState.title.trim() || !formState.code.trim()) {
      setFormError('Title and document code are required.')
      return
    }

    try {
      setIsSaving(true)
      setFormError('')
      setStatus({ type: '', text: '' })

      const url = editingId ? `/api/disclosures/${editingId}` : '/api/disclosures'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolId, ...formState }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to save disclosure')

      const msg = editingId ? 'Disclosure document updated.' : 'Disclosure document added.'
      setStatus({ type: 'success', text: msg })
      toast.success(msg)
      closeModal()
      await fetchDocs()
    } catch (err) {
      setFormError(err.message)
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (doc) => {
    const ok = await confirm({
      title: 'Delete Disclosure?',
      message: `Do you want to delete "${doc.title}" (${doc.code}) from MongoDB?`,
      confirmLabel: 'Delete Document',
      cancelLabel: 'Cancel',
      tone: 'danger',
    })
    if (!ok) return
    try {
      const res = await fetch(`/api/disclosures/${doc.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      setStatus({ type: 'success', text: 'Disclosure deleted.' })
      toast.success('Disclosure deleted.')
      if (editingId === doc.id) closeModal()
      await fetchDocs()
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
            <FileCheck className="h-5 w-5 text-brand-greenDeep" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-brand-charcoal tracking-wide">
              Statutory Disclosures
            </h2>
            <p className="text-xs text-brand-muted mt-0.5">
              Browse, upload, edit, and remove CBSE compliance PDFs per campus branch.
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
            Add Document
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
        <p className="text-xs text-brand-muted text-center py-8">Loading disclosure records...</p>
      ) : docs.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-gray-300 rounded-2xl bg-white space-y-3">
          <p className="text-xs text-brand-muted">
            No disclosure records in MongoDB yet for this branch.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add First Document
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-4 flex items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-brand-charcoal">{doc.title}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-gray-100 text-brand-charcoal/80 border border-gray-200 font-mono">
                    {doc.code}
                  </span>
                  {doc.isPublished === false && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold uppercase">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="text-xs text-brand-muted truncate">
                  {doc.pdfUrl ? doc.pdfUrl : 'No PDF attached yet'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {doc.pdfUrl && (
                  <a
                    href={doc.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg bg-white border border-gray-200 text-brand-muted hover:text-brand-charcoal hover:bg-gray-50 transition-colors"
                    title="Open PDF"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => openEditModal(doc)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/40 hover:bg-brand-greenDeep/5 transition-colors cursor-pointer"
                  title="Edit"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(doc)}
                  className="p-2 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Disclosure Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit Disclosure Document' : 'Add Disclosure Document'}
        subtitle="Upload or link an official compliance PDF and save to MongoDB."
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
              {isSaving ? 'Saving...' : editingId ? 'Update Document' : 'Save Document'}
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldEditor
              label="Certificate / Document Title"
              value={formState.title}
              onChange={(val) => setFormState((prev) => ({ ...prev, title: val }))}
              placeholder="e.g. Fire Safety Certificate"
            />
            <FieldEditor
              label="Document Code"
              value={formState.code}
              onChange={(val) => setFormState((prev) => ({ ...prev, code: val }))}
              placeholder="e.g. FIRE-SAFE-2026"
            />
            <FieldEditor
              label="Academic Year"
              value={formState.academicYear}
              onChange={(val) => setFormState((prev) => ({ ...prev, academicYear: val }))}
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-brand-charcoal tracking-wider uppercase">
                Status
              </label>
              <CustomSelect
                value={formState.isPublished ? 'published' : 'hidden'}
                onChange={(val) =>
                  setFormState((prev) => ({ ...prev, isPublished: val === 'published' }))
                }
                options={[
                  { value: 'published', label: 'Published' },
                  { value: 'hidden', label: 'Hidden' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <FieldEditor
              className="md:col-span-2"
              label="PDF URL"
              value={formState.pdfUrl}
              onChange={(val) => setFormState((prev) => ({ ...prev, pdfUrl: val }))}
              placeholder="/api/media/file/... or https://..."
            />
            <div>
              <input
                type="file"
                ref={pdfInputRef}
                onChange={handleUploadPdf}
                accept="application/pdf"
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploadingPdf}
                onClick={() => pdfInputRef.current?.click()}
                className="w-full py-2.5 px-4 rounded-lg bg-brand-greenDeep/8 border border-brand-greenDeep/25 text-brand-greenDeep hover:bg-brand-greenDeep/15 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                {isUploadingPdf ? 'Uploading PDF...' : 'Upload PDF'}
              </button>
            </div>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}
