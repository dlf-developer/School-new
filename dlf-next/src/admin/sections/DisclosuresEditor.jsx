'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  FileCheck,
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'

export default function DisclosuresEditor({ currentUser }) {
  const userScope = currentUser?.schoolScope || 'all'
  const isScoped = currentUser?.role !== 'superadmin' && ['dlf-sahibabad', 'dlf-greater-noida'].includes(userScope)

  const [schoolId, setSchoolId] = useState(isScoped ? userScope : 'dlf-sahibabad')
  const [docs, setDocs] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [status, setStatus] = useState({ type: '', text: '' })
  const [editingId, setEditingId] = useState(null)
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

  const resetForm = () => {
    setEditingId(null)
    setFormState({
      title: '',
      code: '',
      academicYear: '2026-27',
      pdfUrl: '',
      order: docs.length,
      isPublished: true,
    })
  }

  const startEdit = (doc) => {
    setEditingId(doc.id)
    setFormState({
      title: doc.title || '',
      code: doc.code || '',
      academicYear: doc.academicYear || '2026-27',
      pdfUrl: doc.pdfUrl || '',
      order: doc.order || 0,
      isPublished: doc.isPublished !== false,
    })
  }

  const handleUploadPdf = async (e) => {
    const file = e.target?.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') {
      setStatus({ type: 'error', text: 'Please select a valid PDF file.' })
      return
    }
    try {
      setIsUploadingPdf(true)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('scope', schoolId)
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'PDF upload failed')
      setFormState((prev) => ({ ...prev, pdfUrl: json.url }))
      setStatus({ type: 'success', text: `Uploaded ${file.name}. Click Save to attach it.` })
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    } finally {
      setIsUploadingPdf(false)
      if (pdfInputRef.current) pdfInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formState.title.trim() || !formState.code.trim()) {
      setStatus({ type: 'error', text: 'Title and document code are required.' })
      return
    }

    try {
      setIsSaving(true)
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

      setStatus({ type: 'success', text: 'Disclosure document saved.' })
      resetForm()
      await fetchDocs()
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this disclosure record?')) return
    try {
      const res = await fetch(`/api/disclosures/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      setStatus({ type: 'success', text: 'Disclosure deleted.' })
      if (editingId === id) resetForm()
      await fetchDocs()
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
            <FileCheck className="h-5 w-5 text-brand-gold" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">Statutory Disclosures</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Upload and manage CBSE compliance PDFs per campus branch.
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
            {editingId ? 'Edit Disclosure Document' : 'Add Disclosure Document'}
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
            <label className="text-xs font-semibold text-gray-300 tracking-wider uppercase">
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
              className="w-full py-2.5 px-4 rounded-lg bg-brand-gold/15 border border-brand-gold/40 text-brand-gold hover:bg-brand-gold/25 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {isUploadingPdf ? 'Uploading PDF...' : 'Upload PDF'}
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-gold to-yellow-600 text-black text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? 'Saving...' : editingId ? 'Update Document' : 'Save Document'}
          </button>
        </div>
      </form>

      {isLoading ? (
        <p className="text-xs text-gray-500 text-center py-8">Loading disclosure records...</p>
      ) : docs.length === 0 ? (
        <div className="text-center py-10 border border-gray-800/60 rounded-2xl bg-[#0a0a0f]/50 text-xs text-gray-500">
          No disclosure records in MongoDB yet for this branch.
        </div>
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="bg-[#0a0a10] border border-gray-800/80 rounded-xl p-4 flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-white">{doc.title}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-gray-800 text-gray-300 font-mono">
                    {doc.code}
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  {doc.pdfUrl ? doc.pdfUrl : 'No PDF attached yet'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {doc.pdfUrl && (
                  <a
                    href={doc.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white"
                    title="Open PDF"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => startEdit(doc)}
                  className="p-2 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-brand-gold"
                  title="Edit"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(doc.id)}
                  className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
