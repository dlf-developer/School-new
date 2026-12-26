'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  FileText,
  Plus,
  Trash2,
  Edit3,
  Save,
  CheckCircle2,
  AlertCircle,
  Search,
  ExternalLink,
  Eye,
  Code2,
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  Link2,
  Image as ImageIcon,
  Globe,
} from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'
import ImageUrlPicker from '../components/ImageUrlPicker'
import ImageLibraryModal from '../components/ImageLibraryModal'
import AdminModal from '../components/AdminModal'
import { useFeedback } from '../context/FeedbackContext'
import { useSiteData } from '../../hooks/useSiteData'

function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function sanitizePreviewHtml(rawHtml = '') {
  return String(rawHtml)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '')
}

function getTitleCounterClass(len) {
  if (len === 0) return 'text-brand-muted'
  if (len <= 60) return 'text-emerald-700 font-semibold'
  if (len <= 70) return 'text-amber-700 font-semibold'
  return 'text-red-700 font-semibold'
}

function getDescCounterClass(len) {
  if (len === 0) return 'text-brand-muted'
  if (len >= 120 && len <= 160) return 'text-emerald-700 font-semibold'
  if (len < 120 || len <= 175) return 'text-amber-700 font-semibold'
  return 'text-red-700 font-semibold'
}

const EMPTY_FORM = {
  title: '',
  slug: '',
  category: 'Values & Holistic Pedagogy',
  author: 'School Editorial Team',
  date: '',
  readTime: '5 min read',
  excerpt: '',
  image: '',
  contentHtml: '',
  metaTitle: '',
  metaDescription: '',
  metaKeywords: '',
  status: 'published',
}

export default function BlogsEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const { setSectionDirty } = useSiteData()

  const userScope = currentUser?.schoolScope || 'all'
  const isScoped =
    currentUser?.role !== 'superadmin' &&
    ['dlf-sahibabad', 'dlf-greater-noida'].includes(userScope)

  const [schoolId, setSchoolId] = useState(isScoped ? userScope : 'dlf-sahibabad')
  const [blogs, setBlogs] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [status, setStatus] = useState({ type: '', text: '' })

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editingOriginalSlug, setEditingOriginalSlug] = useState('')
  const [editingOriginalStatus, setEditingOriginalStatus] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [formState, setFormState] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editorMode, setEditorMode] = useState('write')
  const [isInlineImageModalOpen, setIsInlineImageModalOpen] = useState(false)
  const textareaRef = useRef(null)

  const liveOrigin =
    schoolId === 'dlf-greater-noida' ? 'https://www.dlws.edu.in' : 'https://www.dlps.co.in'

  useEffect(() => {
    setSectionDirty('blogs', isModalOpen && isDirty)
    return () => setSectionDirty('blogs', false)
  }, [isModalOpen, isDirty, setSectionDirty])

  const fetchBlogs = useCallback(async () => {
    try {
      setIsLoading(true)
      const res = await fetch(`/api/blogs?schoolId=${schoolId}&includeDrafts=true`, {
        cache: 'no-store',
      })
      const json = await res.json()
      if (res.ok) setBlogs(json.blogs || [])
    } catch {
      setStatus({ type: 'error', text: 'Failed to load blog posts.' })
    } finally {
      setIsLoading(false)
    }
  }, [schoolId])

  useEffect(() => {
    fetchBlogs()
  }, [fetchBlogs])

  const updateField = (field, value) => {
    setFormState((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'title' && !editingId && !slugTouched) {
        next.slug = slugify(value)
      }
      return next
    })
    setIsDirty(true)
  }

  const forceCloseModal = () => {
    setIsModalOpen(false)
    setEditingId(null)
    setEditingOriginalSlug('')
    setEditingOriginalStatus('')
    setSlugTouched(false)
    setFormState(EMPTY_FORM)
    setFormError('')
    setEditorMode('write')
    setIsDirty(false)
  }

  const requestCloseModal = async () => {
    if (isDirty) {
      const ok = await confirm({
        title: 'Discard Unsaved Draft?',
        message: 'You have unsaved blog changes in this modal. Close and discard them?',
        confirmLabel: 'Discard',
        cancelLabel: 'Keep Editing',
        tone: 'danger',
      })
      if (!ok) return
    }
    forceCloseModal()
  }

  const openAddModal = () => {
    setEditingId(null)
    setEditingOriginalSlug('')
    setEditingOriginalStatus('')
    setSlugTouched(false)
    setFormState(EMPTY_FORM)
    setFormError('')
    setEditorMode('write')
    setIsDirty(false)
    setIsModalOpen(true)
  }

  const openEditModal = (blog) => {
    setEditingId(blog.id)
    setEditingOriginalSlug(blog.slug || '')
    setEditingOriginalStatus(blog.status || 'published')
    setSlugTouched(true)
    setFormState({
      title: blog.title || '',
      slug: blog.slug || '',
      category: blog.category || 'General',
      author: blog.author || 'School Editorial Team',
      date: blog.date || '',
      readTime: blog.readTime || '5 min read',
      excerpt: blog.excerpt || '',
      image: blog.image || '',
      contentHtml: blog.contentHtml || '',
      metaTitle: blog.metaTitle || '',
      metaDescription: blog.metaDescription || '',
      metaKeywords: blog.metaKeywords || '',
      status: blog.status || 'published',
    })
    setFormError('')
    setEditorMode('write')
    setIsDirty(false)
    setIsModalOpen(true)
  }

  const insertSnippet = (before, after = '', placeholder = '') => {
    const el = textareaRef.current
    const current = formState.contentHtml || ''
    if (!el) {
      updateField('contentHtml', `${current}${before}${placeholder}${after}`)
      return
    }
    const start = el.selectionStart ?? current.length
    const end = el.selectionEnd ?? current.length
    const selected = current.slice(start, end) || placeholder
    const next = `${current.slice(0, start)}${before}${selected}${after}${current.slice(end)}`
    updateField('contentHtml', next)
    requestAnimationFrame(() => {
      el.focus()
      const cursorPos = start + before.length + selected.length + after.length
      el.setSelectionRange(cursorPos, cursorPos)
    })
  }

  const handleSubmit = async (e) => {
    if (e) e.preventDefault()
    if (!formState.title.trim()) {
      setFormError('Blog title is required.')
      toast.error('Blog title is required.')
      return
    }

    try {
      setIsSaving(true)
      setFormError('')
      setStatus({ type: '', text: '' })

      const url = editingId ? `/api/blogs/${editingId}` : '/api/blogs'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolId, ...formState }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to save blog post')

      const msg = editingId ? 'Blog post updated.' : 'Blog post created in MongoDB.'
      setStatus({ type: 'success', text: msg })
      toast.success(msg)
      forceCloseModal()
      await fetchBlogs()
    } catch (err) {
      setFormError(err.message)
      toast.error(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (blog) => {
    const ok = await confirm({
      title: 'Delete Blog Post?',
      message: `Do you want to permanently delete "${blog.title}" from MongoDB? This cannot be undone.`,
      confirmLabel: 'Delete Blog',
      cancelLabel: 'Cancel',
      tone: 'danger',
    })
    if (!ok) return

    try {
      const res = await fetch(`/api/blogs/${blog.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      toast.success('Blog post deleted.')
      setStatus({ type: 'success', text: 'Blog post deleted.' })
      if (editingId === blog.id) forceCloseModal()
      await fetchBlogs()
    } catch (err) {
      toast.error(err.message)
      setStatus({ type: 'error', text: err.message })
    }
  }

  const schoolOptions = [
    { value: 'dlf-sahibabad', label: 'DLF Public School, Sahibabad' },
    { value: 'dlf-greater-noida', label: 'DLF World School, Greater Noida' },
  ].filter((opt) => !isScoped || opt.value === userScope)

  const filtered = blogs.filter((b) => {
    if (statusFilter !== 'all' && b.status !== statusFilter) return false
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return (
      b.title.toLowerCase().includes(q) ||
      (b.slug && b.slug.toLowerCase().includes(q)) ||
      (b.category && b.category.toLowerCase().includes(q))
    )
  })

  const effectiveMetaTitle = formState.metaTitle || formState.title || 'Article Title'
  const effectiveMetaDesc =
    formState.metaDescription ||
    formState.excerpt ||
    'Write a clear meta description (120–160 characters) to improve search click-through rate.'
  const effectiveSlug = formState.slug || slugify(formState.title) || 'your-post-slug'
  const isSlugChangingOnPublished =
    Boolean(editingId) &&
    editingOriginalStatus === 'published' &&
    editingOriginalSlug &&
    formState.slug &&
    formState.slug !== editingOriginalSlug

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-greenDeep/8 rounded-xl border border-brand-greenDeep/15">
            <FileText className="h-5 w-5 text-brand-greenDeep" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-brand-charcoal tracking-wide">
              School Blogs Manager
            </h2>
            <p className="text-xs text-brand-muted mt-0.5">
              Browse all branch articles, then click Add Blog or Edit to open the editor modal.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[230px]">
            <CustomSelect
              value={schoolId}
              onChange={setSchoolId}
              options={schoolOptions}
              disabled={isScoped}
            />
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4 text-brand-goldlight" />
            New Blog Post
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

      {/* Blog Listing */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="h-3.5 w-3.5 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, slug, or category..."
              className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-brand-charcoal placeholder:text-brand-muted/70 focus:outline-none focus:border-brand-greenDeep focus:ring-2 focus:ring-brand-greenDeep/10"
            />
          </div>
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: `All Status (${blogs.length})` },
              {
                value: 'published',
                label: `Published (${blogs.filter((b) => b.status === 'published').length})`,
              },
              {
                value: 'draft',
                label: `Draft (${blogs.filter((b) => b.status === 'draft').length})`,
              },
            ]}
          />
        </div>

        <p className="text-xs text-brand-muted px-1">
          Showing <strong className="text-brand-charcoal">{filtered.length}</strong> of{' '}
          <strong className="text-brand-charcoal">{blogs.length}</strong> blog post
          {blogs.length === 1 ? '' : 's'}
        </p>

        {isLoading ? (
          <p className="text-xs text-brand-muted text-center py-8">Loading blogs...</p>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-gray-300 rounded-2xl bg-white space-y-3">
            <p className="text-xs text-brand-muted">No matching blog posts found for this branch.</p>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Create First Blog Post
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => (
              <div
                key={b.id}
                className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-brand-greenDeep/10 text-brand-greenDeep border border-brand-greenDeep/20 uppercase font-bold">
                      {b.category}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded uppercase font-bold border ${
                        b.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-gray-100 text-brand-muted border-gray-200'
                      }`}
                    >
                      {b.status}
                    </span>
                    {b.date && <span className="text-[10px] text-brand-muted">{b.date}</span>}
                  </div>
                  <h4 className="text-sm font-semibold text-brand-charcoal truncate">{b.title}</h4>
                  <p className="text-xs text-brand-muted line-clamp-2">{b.excerpt}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {b.status === 'published' && b.slug && (
                    <a
                      href={`${liveOrigin}/blogs/${b.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg bg-white border border-gray-200 text-brand-muted hover:text-brand-greenDeep hover:border-brand-greenDeep/40 hover:bg-brand-greenDeep/5 transition-colors"
                      title="Open live article"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditModal(b)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/40 hover:bg-brand-greenDeep/5 transition-colors cursor-pointer"
                    title="Edit"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(b)}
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
      </div>

      {/* Create / Edit Blog Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={requestCloseModal}
        title={editingId ? 'Edit Blog Post' : 'Create Blog Post'}
        subtitle="Edit content, inline images, and SEO metadata in one modal."
        size="2xl"
        footer={
          <>
            <button
              type="button"
              onClick={requestCloseModal}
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
              {isSaving ? 'Saving...' : editingId ? 'Update Blog' : 'Publish Blog'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldEditor
              label="Post Title"
              value={formState.title}
              onChange={(val) => updateField('title', val)}
              placeholder="Enter blog headline"
            />
            <FieldEditor
              label="Category"
              value={formState.category}
              onChange={(val) => updateField('category', val)}
              placeholder="e.g. CBSE & Academic Excellence"
            />
            <FieldEditor
              label="Author"
              value={formState.author}
              onChange={(val) => updateField('author', val)}
            />
            <div className="grid grid-cols-3 gap-3">
              <FieldEditor
                label="Date Label"
                value={formState.date}
                onChange={(val) => updateField('date', val)}
                placeholder="December 2026"
              />
              <FieldEditor
                label="Read Time"
                value={formState.readTime}
                onChange={(val) => updateField('readTime', val)}
                placeholder="5 min read"
              />
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-brand-charcoal tracking-wider uppercase">
                  Status
                </label>
                <CustomSelect
                  value={formState.status}
                  onChange={(val) => updateField('status', val)}
                  options={[
                    { value: 'published', label: 'Published' },
                    { value: 'draft', label: 'Draft' },
                  ]}
                />
              </div>
            </div>
          </div>

          <FieldEditor
            label="Summary Excerpt"
            type="textarea"
            rows={2}
            value={formState.excerpt}
            onChange={(val) => updateField('excerpt', val)}
          />

          <ImageUrlPicker
            label="Cover Image"
            value={formState.image}
            onChange={(val) => updateField('image', val)}
            scope={schoolId}
          />

          {/* Content HTML Editor */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-brand-charcoal uppercase tracking-wider">
                Article Content (HTML)
              </label>
              <div className="inline-flex rounded-lg border border-gray-200 bg-brand-bg p-0.5">
                <button
                  type="button"
                  onClick={() => setEditorMode('write')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    editorMode === 'write'
                      ? 'bg-white text-brand-greenDeep shadow-xs'
                      : 'text-brand-muted hover:text-brand-charcoal'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setEditorMode('preview')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    editorMode === 'preview'
                      ? 'bg-white text-brand-greenDeep shadow-xs'
                      : 'text-brand-muted hover:text-brand-charcoal'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview
                </button>
              </div>
            </div>

            {editorMode === 'write' ? (
              <div className="rounded-xl border border-gray-200 overflow-hidden bg-white">
                <div className="flex flex-wrap items-center gap-1 p-2 border-b border-gray-100 bg-brand-bg/60">
                  <button
                    type="button"
                    onClick={() => insertSnippet('<h2>', '</h2>\n', 'Section Heading')}
                    title="Heading 2"
                    className="p-1.5 rounded-lg hover:bg-white text-brand-charcoal hover:text-brand-greenDeep border border-transparent hover:border-gray-200 cursor-pointer"
                  >
                    <Heading2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('<h3>', '</h3>\n', 'Subheading')}
                    title="Heading 3"
                    className="p-1.5 rounded-lg hover:bg-white text-brand-charcoal hover:text-brand-greenDeep border border-transparent hover:border-gray-200 cursor-pointer"
                  >
                    <Heading3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('<strong>', '</strong>', 'bold text')}
                    title="Bold"
                    className="p-1.5 rounded-lg hover:bg-white text-brand-charcoal hover:text-brand-greenDeep border border-transparent hover:border-gray-200 cursor-pointer"
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('<em>', '</em>', 'italic text')}
                    title="Italic"
                    className="p-1.5 rounded-lg hover:bg-white text-brand-charcoal hover:text-brand-greenDeep border border-transparent hover:border-gray-200 cursor-pointer"
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertSnippet('<ul>\n  <li>', '</li>\n  <li>Second point</li>\n</ul>\n', 'First point')
                    }
                    title="Bullet list"
                    className="p-1.5 rounded-lg hover:bg-white text-brand-charcoal hover:text-brand-greenDeep border border-transparent hover:border-gray-200 cursor-pointer"
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet('<a href="https://">', '</a>', 'link text')}
                    title="Insert link"
                    className="p-1.5 rounded-lg hover:bg-white text-brand-charcoal hover:text-brand-greenDeep border border-transparent hover:border-gray-200 cursor-pointer"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsInlineImageModalOpen(true)}
                    title="Insert image from Media Library"
                    className="ml-1 px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-semibold text-brand-greenDeep hover:bg-brand-greenDeep/8 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Insert Image
                  </button>
                </div>
                <textarea
                  ref={textareaRef}
                  rows={8}
                  value={formState.contentHtml}
                  onChange={(e) => updateField('contentHtml', e.target.value)}
                  placeholder="<p>Write or paste your HTML article content...</p>"
                  className="w-full px-4 py-3 text-xs font-mono text-brand-charcoal placeholder:text-brand-muted/70 focus:outline-none leading-relaxed"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-gray-200 bg-brand-bg/40 p-6 min-h-[200px] max-h-[380px] overflow-y-auto">
                {formState.contentHtml.trim() ? (
                  <article
                    className="prose prose-sm max-w-none text-brand-charcoal [&_h2]:text-brand-greenDeep [&_h2]:font-bold [&_h2]:text-lg [&_h2]:mt-4 [&_h3]:font-bold [&_h3]:text-base [&_h3]:mt-3 [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-brand-greenDeep [&_a]:underline [&_img]:rounded-xl [&_img]:my-3"
                    dangerouslySetInnerHTML={{ __html: sanitizePreviewHtml(formState.contentHtml) }}
                  />
                ) : (
                  <p className="text-xs text-brand-muted text-center py-8">
                    Nothing to preview yet. Switch to Write and add content.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* SEO & SERP Settings */}
          <div className="rounded-2xl border border-brand-greenDeep/15 bg-brand-bg/60 p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-200 pb-2.5">
              <Globe className="h-4 w-4 text-brand-greenDeep" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-brand-charcoal">
                SEO &amp; Search Preview
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <FieldEditor
                  label="URL Slug"
                  value={formState.slug}
                  onChange={(val) => {
                    setSlugTouched(true)
                    updateField('slug', slugify(val))
                  }}
                  placeholder="e.g. best-cbse-schools-in-ghaziabad"
                />
                {isSlugChangingOnPublished && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    Warning: changing the slug of a published post alters its live URL.
                  </p>
                )}
              </div>
              <FieldEditor
                label="Meta Keywords (comma-separated)"
                value={formState.metaKeywords}
                onChange={(val) => updateField('metaKeywords', val)}
                placeholder="cbse schools in ghaziabad, best schools"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <FieldEditor
                  label="Meta Title"
                  value={formState.metaTitle}
                  onChange={(val) => updateField('metaTitle', val)}
                  placeholder="Target 50–60 characters"
                />
                <p className={`text-[11px] ${getTitleCounterClass(formState.metaTitle.length)}`}>
                  {formState.metaTitle.length} / 60 recommended characters
                </p>
              </div>
              <div className="space-y-1">
                <FieldEditor
                  label="Meta Description"
                  type="textarea"
                  rows={2}
                  value={formState.metaDescription}
                  onChange={(val) => updateField('metaDescription', val)}
                  placeholder="Target 120–160 characters"
                />
                <p className={`text-[11px] ${getDescCounterClass(formState.metaDescription.length)}`}>
                  {formState.metaDescription.length} / 160 recommended characters
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white border border-gray-200 p-4 space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-muted block mb-1">
                Search Result Preview
              </span>
              <p className="text-[11px] text-brand-muted truncate">
                {liveOrigin}/blogs/{effectiveSlug}
              </p>
              <p className="text-sm font-semibold text-[#1a0dab] truncate">{effectiveMetaTitle}</p>
              <p className="text-xs text-[#4d5156] line-clamp-2">{effectiveMetaDesc}</p>
            </div>
          </div>
        </form>
      </AdminModal>

      {/* Inline Media Library Picker for Content HTML */}
      <ImageLibraryModal
        isOpen={isInlineImageModalOpen}
        onClose={() => setIsInlineImageModalOpen(false)}
        scope={schoolId}
        onSelect={(url) => {
          insertSnippet(`<img src="${url}" alt="Blog illustration" class="w-full rounded-xl my-4" />\n`)
          setIsInlineImageModalOpen(false)
        }}
      />
    </div>
  )
}
