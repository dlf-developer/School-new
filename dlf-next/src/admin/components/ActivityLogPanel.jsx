'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { History, RefreshCw, AlertCircle, ChevronLeft, ChevronRight, Search, Eye } from 'lucide-react'
import CustomSelect from './CustomSelect'
import AdminModal from './AdminModal'

const RESOURCE_OPTIONS = [
  { value: 'all', label: 'All Resources' },
  { value: 'school', label: 'Branch Schools' },
  { value: 'section', label: 'Global Sections' },
  { value: 'blog', label: 'Blogs' },
  { value: 'faq', label: 'FAQs' },
  { value: 'achievement', label: 'Achievements' },
  { value: 'disclosure', label: 'Disclosures' },
  { value: 'media', label: 'Media Library' },
  { value: 'submission', label: 'Counselling Inbox' },
  { value: 'seo', label: 'SEO Overrides' },
  { value: 'user', label: 'Admin Users' },
  { value: 'auth', label: 'Sign-Ins' },
]

const ACTION_OPTIONS = [
  { value: 'all', label: 'All Actions' },
  { value: 'create', label: 'Create' },
  { value: 'update', label: 'Update' },
  { value: 'delete', label: 'Delete' },
  { value: 'reset', label: 'Reset' },
  { value: 'upload', label: 'Upload' },
  { value: 'login', label: 'Login' },
  { value: 'cleanup', label: 'Cleanup' },
]

const SCOPE_OPTIONS = [
  { value: 'all', label: 'All Scopes' },
  { value: 'master', label: 'Master Group' },
  { value: 'dlf-sahibabad', label: 'DLPS Sahibabad' },
  { value: 'dlf-greater-noida', label: 'DLWS Greater Noida' },
]

function actionBadgeClass(action) {
  if (action === 'delete' || action === 'cleanup' || action === 'reset') {
    return 'bg-red-50 text-red-700 border-red-200'
  }
  if (action === 'create' || action === 'upload') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  if (action === 'login') {
    return 'bg-sky-50 text-sky-700 border-sky-200'
  }
  return 'bg-brand-greenDeep/8 text-brand-greenDeep border-brand-greenDeep/15'
}

export default function ActivityLogPanel() {
  const [logs, setLogs] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pageSize: 50, total: 0, totalPages: 1 })
  const [resourceType, setResourceType] = useState('all')
  const [action, setAction] = useState('all')
  const [scope, setScope] = useState('all')
  const [actorEmail, setActorEmail] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedLog, setSelectedLog] = useState(null)

  const fetchLogs = useCallback(
    async (page = 1) => {
      try {
        setIsLoading(true)
        setError('')
        const params = new URLSearchParams({
          page: String(page),
          resourceType,
          action,
          scope,
        })
        if (actorEmail.trim()) params.set('actorEmail', actorEmail.trim())
        const res = await fetch(`/api/admin/audit-logs?${params.toString()}`, {
          cache: 'no-store',
        })
        const json = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(json?.error || 'Failed to load activity logs.')
        setLogs(json.logs || [])
        setPagination(json.pagination || { page: 1, pageSize: 50, total: 0, totalPages: 1 })
      } catch (err) {
        setError(err.message || 'Failed to load activity logs.')
      } finally {
        setIsLoading(false)
      }
    },
    [resourceType, action, scope, actorEmail]
  )

  useEffect(() => {
    fetchLogs(1)
  }, [fetchLogs])

  return (
    <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
        <div className="flex items-center gap-2.5">
          <History className="h-4 w-4 text-brand-greenDeep" />
          <h3 className="text-sm font-bold text-brand-charcoal uppercase tracking-wider">
            Admin Activity Log ({pagination.total})
          </h3>
        </div>
        <button
          type="button"
          onClick={() => fetchLogs(pagination.page)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <CustomSelect
          value={resourceType}
          onChange={setResourceType}
          options={RESOURCE_OPTIONS}
        />
        <CustomSelect value={action} onChange={setAction} options={ACTION_OPTIONS} />
        <CustomSelect value={scope} onChange={setScope} options={SCOPE_OPTIONS} />
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={actorEmail}
            onChange={(e) => setActorEmail(e.target.value)}
            placeholder="Filter by actor email..."
            className="w-full h-[38px] pl-8 pr-3 rounded-xl border border-gray-200 bg-white text-xs text-brand-charcoal focus:outline-none focus:ring-2 focus:ring-brand-greenDeep/20 focus:border-brand-greenDeep"
          />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <p className="text-xs text-brand-muted py-6">Loading activity log...</p>
      ) : logs.length === 0 ? (
        <p className="text-xs text-brand-muted py-6 text-center bg-brand-bg/50 border border-dashed border-gray-300 rounded-xl">
          No activity entries match these filters yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-200 text-[10px] uppercase tracking-wider text-brand-muted">
                <th className="py-2.5 pr-3">Timestamp</th>
                <th className="py-2.5 px-3">Actor</th>
                <th className="py-2.5 px-3">Action</th>
                <th className="py-2.5 px-3">Resource</th>
                <th className="py-2.5 px-3">Scope</th>
                <th className="py-2.5 px-3">Summary</th>
                <th className="py-2.5 pl-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.map((entry) => (
                <tr
                  key={entry.id}
                  onClick={() => setSelectedLog(entry)}
                  className="hover:bg-brand-bg/50 cursor-pointer"
                >
                  <td className="py-2.5 pr-3 text-brand-muted whitespace-nowrap">
                    {new Date(entry.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-brand-charcoal whitespace-nowrap">
                    {entry.actorEmail}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${actionBadgeClass(
                        entry.action
                      )}`}
                    >
                      {entry.action}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-brand-charcoal whitespace-nowrap">
                    {entry.resourceType}
                  </td>
                  <td className="py-2.5 px-3 text-brand-muted whitespace-nowrap">
                    {entry.scope}
                  </td>
                  <td className="py-2.5 px-3 text-brand-charcoal max-w-md truncate">
                    {entry.summary}
                  </td>
                  <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedLog(entry)
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-[11px] font-semibold text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/40 cursor-pointer"
                    >
                      <Eye className="h-3 w-3" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs text-brand-muted">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => fetchLogs(pagination.page - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-brand-bg disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => fetchLogs(pagination.page + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-brand-bg disabled:opacity-40 cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <AdminModal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title="Activity Log Details"
        subtitle={selectedLog ? new Date(selectedLog.createdAt).toLocaleString() : ''}
        size="md"
        footer={
          <button
            type="button"
            onClick={() => setSelectedLog(null)}
            className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
          >
            Close
          </button>
        }
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 bg-brand-bg/70 border border-gray-200 rounded-xl p-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-brand-muted block">Actor</span>
                <p className="font-semibold text-brand-charcoal break-all">{selectedLog.actorEmail}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-brand-muted block">Role</span>
                <p className="font-semibold text-brand-greenDeep uppercase">{selectedLog.actorRole}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-brand-muted block">Action</span>
                <span className={`inline-flex px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase mt-0.5 ${actionBadgeClass(selectedLog.action)}`}>
                  {selectedLog.action}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-brand-muted block">Scope</span>
                <p className="font-semibold text-brand-charcoal">{selectedLog.scope}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-brand-muted block">Resource Type</span>
                <p className="font-semibold text-brand-charcoal">{selectedLog.resourceType}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-brand-muted block">Resource ID</span>
                <p className="font-mono text-brand-charcoal break-all">{selectedLog.resourceId || '—'}</p>
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold text-brand-muted block">Full Summary</span>
              <p className="p-3.5 rounded-xl bg-white border border-gray-200 text-brand-charcoal leading-relaxed break-words">
                {selectedLog.summary}
              </p>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  )
}
