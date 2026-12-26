'use client'

import React, { Suspense } from 'react'
import AdminApp from '@/admin/AdminApp'

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-bg flex items-center justify-center text-brand-muted font-sans">
          <div className="flex items-center gap-3 bg-white border border-brand-greenDeep/10 px-6 py-4 rounded-2xl shadow-sm">
            <div className="w-5 h-5 border-2 border-brand-greenDeep border-t-transparent rounded-full animate-spin" />
            <span className="text-xs uppercase tracking-wider font-semibold text-brand-charcoal">
              Loading admin workspace...
            </span>
          </div>
        </div>
      }
    >
      <AdminApp />
    </Suspense>
  )
}
