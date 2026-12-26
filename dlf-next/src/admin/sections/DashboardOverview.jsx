'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  LayoutDashboard,
  FileText,
  HelpCircle,
  Award,
  FileCheck,
  Inbox,
  ImageIcon,
  Film,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  Plus,
  Upload,
} from 'lucide-react'

function formatRelative(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const STATUS_STYLES = {
  new: 'bg-amber-50 text-amber-800 border-amber-200',
  reviewed: 'bg-sky-50 text-sky-800 border-sky-200',
  contacted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  archived: 'bg-gray-100 text-brand-muted border-gray-200',
}

export default function DashboardOverview({ currentUser, onNavigateSection }) {
  const [data, setData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchOverview = useCallback(async () => {
    try {
      setIsLoading(true)
      setError('')
      const res = await fetch('/api/admin/overview', { cache: 'no-store' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to load dashboard overview.')
      setData(json)
    } catch (err) {
      setError(err.message || 'Failed to load dashboard overview.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOverview()
  }, [fetchOverview])

  const counts = data?.counts || {}
  const mediaDevCount = counts.media?.dev || 0
  const isSuperAdmin = currentUser?.role === 'superadmin'

  const summaryRows = [
    {
      id: 'blogs',
      label: 'School Blogs',
      value: counts.blogs?.total ?? 0,
      meta: `${counts.blogs?.published ?? 0} published · ${counts.blogs?.draft ?? 0} draft`,
      icon: FileText,
    },
    {
      id: 'submissions',
      label: 'Counselling Enquiries',
      value: counts.submissions?.total ?? 0,
      meta: `${counts.submissions?.new ?? 0} new awaiting review`,
      icon: Inbox,
    },
    {
      id: 'faqs',
      label: 'FAQs',
      value: counts.faqs?.total ?? 0,
      meta: `${counts.faqs?.active ?? 0} visible on site`,
      icon: HelpCircle,
    },
    {
      id: 'achievements',
      label: 'Achievements',
      value: counts.achievements?.total ?? 0,
      meta: 'Student & school honours',
      icon: Award,
    },
    {
      id: 'disclosures',
      label: 'Statutory Disclosures',
      value: counts.disclosures?.total ?? 0,
      meta: `${counts.disclosures?.published ?? 0} published PDFs`,
      icon: FileCheck,
    },
    {
      id: 'mediaLibrary',
      label: 'Media Library',
      value: counts.media?.all ?? 0,
      meta: `${counts.media?.image ?? 0} images · ${counts.media?.video ?? 0} videos · ${counts.media?.pdf ?? 0} PDFs`,
      icon: ImageIcon,
    },
  ]

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-greenDeep/8 rounded-xl border border-brand-greenDeep/15">
            <LayoutDashboard className="h-5 w-5 text-brand-greenDeep" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-brand-charcoal tracking-wide">
              Welcome back, {currentUser?.name || 'Admin'}
            </h2>
            <p className="text-xs text-brand-muted mt-0.5">
              Live snapshot of content, enquiries, and media across your authorized portals.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchOverview}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:border-brand-greenDeep/40 hover:text-brand-greenDeep transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh Stats
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => onNavigateSection?.('blogs')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
        >
          <Plus className="h-3.5 w-3.5 text-brand-goldlight" />
          Manage Blogs
        </button>
        <button
          type="button"
          onClick={() => onNavigateSection?.('mediaLibrary')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-brand-greenDeep/20 text-brand-greenDeep hover:bg-brand-greenDeep/6 text-xs font-semibold transition-colors cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5" />
          Upload Media
        </button>
        <button
          type="button"
          onClick={() => onNavigateSection?.('faqs')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-brand-charcoal hover:border-brand-greenDeep/40 hover:text-brand-greenDeep text-xs font-semibold transition-colors cursor-pointer"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          Add FAQ
        </button>
        <button
          type="button"
          onClick={() => onNavigateSection?.('submissions')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-brand-charcoal hover:border-brand-greenDeep/40 hover:text-brand-greenDeep text-xs font-semibold transition-colors cursor-pointer"
        >
          <Inbox className="h-3.5 w-3.5" />
          Review Enquiries
        </button>
      </div>

      {/* Dev Uploads Reminder (superadmin only when > 0) */}
      {isSuperAdmin && mediaDevCount > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900">
            <Film className="h-4 w-4 text-amber-700 shrink-0" />
            <span>
              <strong>{mediaDevCount}</strong> media file{mediaDevCount === 1 ? '' : 's'} tagged as{' '}
              <strong>Dev Uploads</strong> are currently in the Media Library.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection?.('mediaLibrary')}
            className="text-xs font-bold text-amber-900 hover:underline inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"
          >
            Review in Media Library
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Summary Counts Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {summaryRows.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateSection?.(item.id)}
              className="text-left bg-white border border-brand-greenDeep/12 hover:border-brand-greenDeep/40 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-brand-muted">{item.label}</span>
                <div className="p-2 rounded-xl bg-brand-bg border border-gray-200 text-brand-greenDeep">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-bold text-brand-charcoal tabular-nums">
                  {isLoading && !data ? '—' : item.value}
                </p>
                <p className="text-[11px] text-brand-muted mt-1">{item.meta}</p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Recent Activity Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Enquiries */}
        <div className="bg-white border border-brand-greenDeep/12 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="text-sm font-bold text-brand-charcoal flex items-center gap-2">
              <Inbox className="h-4 w-4 text-brand-greenDeep" />
              Recent Counselling Enquiries
            </h3>
            <button
              type="button"
              onClick={() => onNavigateSection?.('submissions')}
              className="text-xs font-semibold text-brand-greenDeep hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Open Inbox
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {!data || data.recentSubmissions.length === 0 ? (
            <p className="text-xs text-brand-muted py-6 text-center">
              {isLoading ? 'Loading enquiries...' : 'No counselling enquiries received yet.'}
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {data.recentSubmissions.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-brand-charcoal truncate">{item.name}</p>
                    <p className="text-[11px] text-brand-muted truncate">
                      {item.phone} · {item.schoolId.replace('dlf-', '').toUpperCase()}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full border uppercase font-bold ${
                        STATUS_STYLES[item.status] || STATUS_STYLES.new
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="text-[10px] text-brand-muted">
                      {formatRelative(item.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Updated Blogs */}
        <div className="bg-white border border-brand-greenDeep/12 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="text-sm font-bold text-brand-charcoal flex items-center gap-2">
              <FileText className="h-4 w-4 text-brand-greenDeep" />
              Recently Updated Blogs
            </h3>
            <button
              type="button"
              onClick={() => onNavigateSection?.('blogs')}
              className="text-xs font-semibold text-brand-greenDeep hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Manage Blogs
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {!data || data.recentBlogs.length === 0 ? (
            <p className="text-xs text-brand-muted py-6 text-center">
              {isLoading ? 'Loading blogs...' : 'No blog posts stored yet.'}
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {data.recentBlogs.map((blog) => (
                <div key={blog.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-brand-charcoal truncate">
                      {blog.title}
                    </p>
                    <p className="text-[11px] text-brand-muted truncate">
                      {blog.category} · {blog.schoolId.replace('dlf-', '').toUpperCase()}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border uppercase font-bold shrink-0 ${
                      blog.status === 'published'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-gray-100 text-brand-muted border-gray-200'
                    }`}
                  >
                    {blog.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
