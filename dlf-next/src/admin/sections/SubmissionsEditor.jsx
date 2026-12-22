'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Inbox, RefreshCw } from 'lucide-react'
import CustomSelect from '../components/CustomSelect'

export default function SubmissionsEditor({ currentUser }) {
  const userScope = currentUser?.schoolScope || 'all'
  const isScoped = currentUser?.role !== 'superadmin' && ['dlf-sahibabad', 'dlf-greater-noida'].includes(userScope)

  const [schoolId, setSchoolId] = useState(isScoped ? userScope : 'all')
  const [requests, setRequests] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchSubmissions = useCallback(async () => {
    try {
      setIsLoading(true)
      const res = await fetch(`/api/submissions/counselling?schoolId=${schoolId}`, {
        cache: 'no-store',
      })
      const json = await res.json()
      if (res.ok) setRequests(json.requests || [])
    } finally {
      setIsLoading(false)
    }
  }, [schoolId])

  useEffect(() => {
    fetchSubmissions()
  }, [fetchSubmissions])

  const scopeOptions = [
    { value: 'all', label: 'All Branches' },
    { value: 'dlf-sahibabad', label: 'DLF Public School, Sahibabad' },
    { value: 'dlf-greater-noida', label: 'DLF World School, Greater Noida' },
  ].filter((opt) => !isScoped || opt.value === userScope)

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-brand-gold/10 rounded-xl border border-brand-gold/20">
            <Inbox className="h-5 w-5 text-brand-gold" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">Counselling &amp; Enquiry Inbox</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Review parent and student consultation requests stored in MongoDB.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="min-w-[230px]">
            <CustomSelect value={schoolId} onChange={setSchoolId} options={scopeOptions} disabled={isScoped} />
          </div>
          <button
            type="button"
            onClick={fetchSubmissions}
            className="p-2.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white"
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-xs text-gray-500 text-center py-8">Loading consultation requests...</p>
      ) : requests.length === 0 ? (
        <div className="text-center py-12 border border-gray-800/60 rounded-2xl bg-[#0a0a0f]/50 text-xs text-gray-500">
          No consultation requests submitted yet.
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <div
              key={req.id}
              className="bg-[#0a0a10] border border-gray-800/80 rounded-xl p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-white">{req.name}</span>
                  <span className="text-xs text-brand-gold font-mono">{req.phone}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-gray-800 text-gray-300 uppercase font-bold">
                    {req.schoolId}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-brand-gold/15 text-brand-gold border border-brand-gold/30 uppercase font-bold">
                    {req.category}
                  </span>
                </div>
                <span className="text-[10px] text-gray-500">
                  {req.createdAt ? new Date(req.createdAt).toLocaleString() : ''}
                </span>
              </div>
              {req.notes && <p className="text-xs text-gray-400">{req.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
