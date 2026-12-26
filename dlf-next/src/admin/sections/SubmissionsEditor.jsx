'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Inbox,
  RefreshCw,
  Search,
  Download,
  Phone,
  Trash2,
  Save,
  Edit3,
  X,
} from 'lucide-react'
import CustomSelect from '../components/CustomSelect'
import AdminModal from '../components/AdminModal'
import { useFeedback } from '../context/FeedbackContext'

const STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'archived', label: 'Archived' },
]

const STATUS_FILTER_OPTIONS = [{ value: 'all', label: 'All Statuses' }, ...STATUS_OPTIONS]

const STATUS_BADGE = {
  new: 'bg-amber-50 text-amber-800 border-amber-200',
  reviewed: 'bg-sky-50 text-sky-800 border-sky-200',
  contacted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  archived: 'bg-gray-100 text-brand-muted border-gray-200',
}

function escapeCsvCell(value) {
  let str = String(value ?? '')
  // Prevent CSV formula injection when opened in Excel/Sheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  return `"${str.replace(/"/g, '""')}"`
}

export default function SubmissionsEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const userScope = currentUser?.schoolScope || 'all'
  const isScoped =
    currentUser?.role !== 'superadmin' &&
    ['dlf-sahibabad', 'dlf-greater-noida'].includes(userScope)

  const [schoolId, setSchoolId] = useState(isScoped ? userScope : 'all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [requests, setRequests] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeNoteReq, setActiveNoteReq] = useState(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [busyId, setBusyId] = useState(null)

  const fetchSubmissions = useCallback(async () => {
    try {
      setIsLoading(true)
      const res = await fetch(`/api/submissions/counselling?schoolId=${schoolId}`, {
        cache: 'no-store',
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to load enquiries.')
      const list = json.requests || []
      setRequests(list)
    } catch (err) {
      toast.error(err.message || 'Failed to load enquiries.')
    } finally {
      setIsLoading(false)
    }
  }, [schoolId, toast])

  useEffect(() => {
    fetchSubmissions()
  }, [fetchSubmissions])

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return requests.filter((req) => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false
      if (!q) return true
      return (
        (req.name || '').toLowerCase().includes(q) ||
        (req.phone || '').toLowerCase().includes(q) ||
        (req.category || '').toLowerCase().includes(q) ||
        (req.notes || '').toLowerCase().includes(q) ||
        (req.adminNotes || '').toLowerCase().includes(q)
      )
    })
  }, [requests, statusFilter, searchQuery])

  const handleStatusChange = async (reqId, nextStatus) => {
    try {
      setBusyId(reqId)
      const res = await fetch(`/api/submissions/counselling/${reqId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to update status.')
      setRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, ...json.request } : r))
      )
      toast.success(`Status updated to ${nextStatus}.`)
    } catch (err) {
      toast.error(err.message || 'Failed to update status.')
    } finally {
      setBusyId(null)
    }
  }

  const openNotesModal = (req) => {
    setActiveNoteReq(req)
    setNoteDraft(req.adminNotes || '')
  }

  const handleSaveNotes = async (reqId) => {
    try {
      setBusyId(reqId)
      const res = await fetch(`/api/submissions/counselling/${reqId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminNotes: noteDraft }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to save internal notes.')
      setRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, ...json.request } : r))
      )
      setActiveNoteReq(null)
      toast.success('Internal notes saved.')
    } catch (err) {
      toast.error(err.message || 'Failed to save notes.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (req) => {
    const ok = await confirm({
      title: 'Delete Enquiry?',
      message: `Remove the counselling request from "${req.name}" (${req.phone})? This cannot be undone.`,
      confirmLabel: 'Delete Enquiry',
      cancelLabel: 'Cancel',
      tone: 'danger',
    })
    if (!ok) return

    try {
      setBusyId(req.id)
      const res = await fetch(`/api/submissions/counselling/${req.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to delete enquiry.')
      setRequests((prev) => prev.filter((r) => r.id !== req.id))
      toast.success('Enquiry deleted.')
    } catch (err) {
      toast.error(err.message || 'Failed to delete enquiry.')
    } finally {
      setBusyId(null)
    }
  }

  const handleExportCsv = () => {
    if (filteredRequests.length === 0) {
      toast.info('No enquiries match the current filters to export.')
      return
    }
    const headers = [
      'Date',
      'Name',
      'Phone',
      'School',
      'Role',
      'Category',
      'Status',
      'Parent Notes',
      'Admin Notes',
    ]
    const rows = filteredRequests.map((r) => [
      r.createdAt ? new Date(r.createdAt).toISOString() : '',
      r.name,
      r.phone,
      r.schoolId,
      r.role,
      r.category,
      r.status,
      r.notes,
      r.adminNotes,
    ])
    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `counselling-enquiries-${schoolId}-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success(`Exported ${filteredRequests.length} enquiry row(s) to CSV.`)
  }

  const scopeOptions = [
    { value: 'all', label: 'All Branches' },
    { value: 'dlf-sahibabad', label: 'DLF Public School, Sahibabad' },
    { value: 'dlf-greater-noida', label: 'DLF World School, Greater Noida' },
  ].filter((opt) => !isScoped || opt.value === userScope)

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-greenDeep/8 rounded-xl border border-brand-greenDeep/15">
            <Inbox className="h-5 w-5 text-brand-greenDeep" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-brand-charcoal tracking-wide">
              Counselling &amp; Enquiry Inbox
            </h2>
            <p className="text-xs text-brand-muted mt-0.5">
              Track follow-ups, record internal notes, export safe CSVs, and clear spam submissions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:border-brand-greenDeep/40 hover:text-brand-greenDeep transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={fetchSubmissions}
            className="p-2.5 rounded-xl bg-white border border-gray-200 text-brand-muted hover:text-brand-greenDeep hover:border-brand-greenDeep/40 hover:bg-brand-greenDeep/5 transition-colors cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, phone, notes..."
            className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-8 py-2.5 text-xs text-brand-charcoal placeholder:text-brand-muted/70 focus:outline-none focus:border-brand-greenDeep focus:ring-2 focus:ring-brand-greenDeep/10"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-charcoal cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <CustomSelect
          value={schoolId}
          onChange={setSchoolId}
          options={scopeOptions}
          disabled={isScoped}
        />
        <CustomSelect
          value={statusFilter}
          onChange={setStatusFilter}
          options={STATUS_FILTER_OPTIONS}
        />
      </div>

      <p className="text-xs text-brand-muted px-1">
        Showing <strong className="text-brand-charcoal">{filteredRequests.length}</strong> of{' '}
        <strong className="text-brand-charcoal">{requests.length}</strong> enquir
        {requests.length === 1 ? 'y' : 'ies'}
      </p>

      {isLoading ? (
        <p className="text-xs text-brand-muted text-center py-8">
          Loading consultation requests...
        </p>
      ) : filteredRequests.length === 0 ? (
        <div className="text-center py-12 border border-gray-200 rounded-2xl bg-white text-xs text-brand-muted">
          No consultation requests match the current filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((req) => {
            const isBusy = busyId === req.id
            return (
              <div
                key={req.id}
                className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-2xl p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-brand-charcoal">{req.name}</span>
                      <a
                        href={`tel:${req.phone}`}
                        className="inline-flex items-center gap-1 text-xs text-brand-greenDeep font-mono font-semibold hover:underline"
                      >
                        <Phone className="h-3 w-3" />
                        {req.phone}
                      </a>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-brand-charcoal/80 border border-gray-200 uppercase font-bold">
                        {req.schoolId}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-greenDeep/10 text-brand-greenDeep border border-brand-greenDeep/20 uppercase font-bold">
                        {req.category}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border uppercase font-bold ${
                          STATUS_BADGE[req.status] || STATUS_BADGE.new
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-brand-muted">
                      {req.createdAt ? new Date(req.createdAt).toLocaleString('en-IN') : ''}
                      {req.updatedBy ? ` · Updated by ${req.updatedBy}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-36">
                      <CustomSelect
                        value={req.status || 'new'}
                        disabled={isBusy}
                        onChange={(val) => handleStatusChange(req.id, val)}
                        options={STATUS_OPTIONS}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => openNotesModal(req)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/40 hover:bg-brand-greenDeep/5 cursor-pointer"
                      title="Edit internal notes"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Notes</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(req)}
                      className="p-2 rounded-xl bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                      title="Delete enquiry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {req.notes && (
                  <p className="text-xs text-brand-charcoal/90 bg-brand-bg/70 border border-gray-100 rounded-xl px-3.5 py-2.5">
                    {req.notes}
                  </p>
                )}

                {req.adminNotes && (
                  <p className="text-[11px] text-brand-muted bg-emerald-50/50 border border-emerald-200/70 rounded-xl px-3.5 py-2">
                    <strong className="text-emerald-800">Staff Note:</strong> {req.adminNotes}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}

      <AdminModal
        isOpen={Boolean(activeNoteReq)}
        onClose={() => setActiveNoteReq(null)}
        title={activeNoteReq ? `Staff Notes — ${activeNoteReq.name}` : 'Staff Notes'}
        subtitle="Internal notes are visible only to authenticated admin staff."
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setActiveNoteReq(null)}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!activeNoteReq || busyId === activeNoteReq.id}
              onClick={() => activeNoteReq && handleSaveNotes(activeNoteReq.id)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5 text-brand-goldlight" />
              Save Notes
            </button>
          </>
        }
      >
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-brand-charcoal">
            Internal Follow-up Notes
          </label>
          <textarea
            rows={5}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Log call outcome, follow-up date, counsellor assigned..."
            className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-brand-charcoal placeholder:text-brand-muted/70 focus:outline-none focus:border-brand-greenDeep focus:ring-2 focus:ring-brand-greenDeep/10"
          />
        </div>
      </AdminModal>
    </div>
  )
}
