'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { FileText, Plus, Trash2, Edit3, Save, X, CheckCircle2, AlertCircle, Search } from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'
import ImageUrlPicker from '../components/ImageUrlPicker'

export default function BlogsEditor({ currentUser }) {
  const userScope = currentUser?.schoolScope || 'all'
  const isScoped = currentUser?.role !== 'superadmin' && ['dlf-sahibabad', 'dlf-greater-noida'].includes(userScope)

  const [schoolId, setSchoolId] = useState(isScoped ? userScope : 'dlf-sahibabad')
  const [blogs, setBlogs] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [status, setStatus] = useState({ type: '', text: '' })

  const [editingId, setEditingId] = useState(null)
  const [formState, setFormState] = useState({
    title: '',
    category: 'Values & Holistic Pedagogy',
    author: 'School Editorial Team',
    date: '',
    readTime: '5 min read',
    excerpt: '',
    image: '',
    contentHtml: '',
    status: 'published',
  })
  const [isSaving, setIsSaving] = useState(false)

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

  const resetForm = () => {
    setEditingId(null)
    setFormState({
      title: '',
      category: 'Values & Holistic Pedagogy',
      author: 'School Editorial Team',
      date: '',
      readTime: '5 min read',
      excerpt: '',
      image: '',
      contentHtml: '',
      status: 'published',
    })
  }

  const startEdit = (blog) => {
    setEditingId(blog.id)
    setFormState({
      title: blog.title || '',
      category: blog.category || 'General',
      author: blog.author || 'School Editorial Team',
      date: blog.date || '',
      readTime: blog.readTime || '5 min read',
      excerpt: blog.excerpt || '',
      image: blog.image || '',
      contentHtml: blog.contentHtml || '',
      status: blog.status || 'published',
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formState.title.trim()) {
      setStatus({ type: 'error', text: 'Blog title is required.' })
      return
    }

    try {
      setIsSaving(true)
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

      setStatus({
        type: 'success',
        text: editingId ? 'Blog post updated.' : 'Blog post published to database.',
      })
      resetForm()
      await fetchBlogs()
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this blog post from MongoDB?')) return
    try {
      const res = await fetch(`/api/blogs/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Delete failed')
      setStatus({ type: 'success', text: 'Blog post deleted.' })
      if (editingId === id) resetForm()
      await fetchBlogs()
    } catch (err) {
      setStatus({ type: 'error', text: err.message })
    }
  }

  const schoolOptions = [
    { value: 'dlf-sahibabad', label: 'DLF Public School, Sahibabad' },
    { value: 'dlf-greater-noida', label: 'DLF World School, Greater Noida' },
  ].filter((opt) => !isScoped || opt.value === userScope)

  const filtered = blogs.filter((b) => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return (
      b.title.toLowerCase().includes(q) ||
      (b.category && b.category.toLowerCase().includes(q))
    )
  })

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-gold/10 rounded-xl border border-brand-gold/20">
            <FileText className="h-5 w-5 text-brand-gold" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">School Blogs Manager</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Publish and edit branch-isolated articles for DLPS and DLWS.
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
            {editingId ? 'Edit Blog Post' : 'Create Blog Post'}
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
            label="Post Title"
            value={formState.title}
            onChange={(val) => setFormState((prev) => ({ ...prev, title: val }))}
            placeholder="Enter blog headline"
          />
          <FieldEditor
            label="Category"
            value={formState.category}
            onChange={(val) => setFormState((prev) => ({ ...prev, category: val }))}
            placeholder="e.g. CBSE & Academic Excellence"
          />
          <FieldEditor
            label="Author"
            value={formState.author}
            onChange={(val) => setFormState((prev) => ({ ...prev, author: val }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <FieldEditor
              label="Date Label"
              value={formState.date}
              onChange={(val) => setFormState((prev) => ({ ...prev, date: val }))}
              placeholder="December 2026"
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300 tracking-wider uppercase">
                Status
              </label>
              <CustomSelect
                value={formState.status}
                onChange={(val) => setFormState((prev) => ({ ...prev, status: val }))}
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
          onChange={(val) => setFormState((prev) => ({ ...prev, excerpt: val }))}
        />

        <ImageUrlPicker
          label="Cover Image"
          value={formState.image}
          onChange={(val) => setFormState((prev) => ({ ...prev, image: val }))}
          scope={schoolId}
        />

        <FieldEditor
          label="Article Content (HTML or Paragraphs)"
          type="textarea"
          rows={6}
          value={formState.contentHtml}
          onChange={(val) => setFormState((prev) => ({ ...prev, contentHtml: val }))}
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-gold to-yellow-600 text-black text-xs font-bold uppercase tracking-wider hover:brightness-110 transition-all disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {isSaving ? 'Saving...' : editingId ? 'Update Blog' : 'Publish Blog'}
          </button>
        </div>
      </form>

      <div className="space-y-4">
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search branch blogs..."
            className="w-full bg-[#12121a] border border-gray-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-brand-gold/60"
          />
        </div>

        {isLoading ? (
          <p className="text-xs text-gray-500 text-center py-8">Loading blogs...</p>
        ) : filtered.length === 0 ? (
          <div className="text-center py-10 border border-gray-800/60 rounded-2xl bg-[#0a0a0f]/50 text-xs text-gray-500">
            No blog posts in MongoDB for this branch yet.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => (
              <div
                key={b.id}
                className="bg-[#0a0a10] border border-gray-800/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-brand-gold/15 text-brand-gold border border-brand-gold/30 uppercase font-bold">
                      {b.category}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded uppercase font-bold ${
                        b.status === 'published'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-gray-800 text-gray-400'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="text-[10px] text-gray-500">{b.date}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-white">{b.title}</h4>
                  <p className="text-xs text-gray-400 line-clamp-2">{b.excerpt}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(b)}
                    className="p-2 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-brand-gold"
                    title="Edit"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(b.id)}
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
    </div>
  )
}
