'use client'

import React from 'react'
import { Edit3 } from 'lucide-react'

export default function SectionSummaryCard({
  title,
  subtitle = '',
  icon: Icon = null,
  actionLabel = 'Edit',
  onEdit,
  extraActions = null,
  thumbnail = '',
  badge = '',
  badgeTone = 'default',
  fields = [],
  children = null,
}) {
  const badgeClass =
    badgeTone === 'success'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : badgeTone === 'warning'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : badgeTone === 'danger'
      ? 'bg-red-50 text-red-700 border-red-200'
      : 'bg-brand-greenDeep/8 text-brand-greenDeep border-brand-greenDeep/15'

  return (
    <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-3.5">
        <div className="flex items-start gap-3 min-w-0">
          {Icon && (
            <div className="p-2 rounded-xl bg-brand-greenDeep/8 border border-brand-greenDeep/15 shrink-0 mt-0.5">
              <Icon className="h-4 w-4 text-brand-greenDeep" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-brand-greenDeep tracking-wide">{title}</h3>
              {badge && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full border uppercase font-bold ${badgeClass}`}
                >
                  {badge}
                </span>
              )}
            </div>
            {subtitle && <p className="text-xs text-brand-muted mt-0.5">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {extraActions}
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-brand-charcoal hover:text-brand-greenDeep hover:border-brand-greenDeep/40 hover:bg-brand-greenDeep/5 transition-colors cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5" />
              {actionLabel}
            </button>
          )}
        </div>
      </div>

      {thumbnail || fields.length > 0 ? (
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          {thumbnail && (
            <div className="w-full sm:w-36 h-24 rounded-xl border border-gray-200 bg-brand-bg overflow-hidden shrink-0">
              <img
                src={thumbnail}
                alt={title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          {fields.length > 0 && (
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 w-full">
              {fields.map((f, idx) => (
                <div
                  key={`${f.label}-${idx}`}
                  className={f.full ? 'sm:col-span-2 lg:col-span-3 space-y-0.5' : 'space-y-0.5'}
                >
                  <span className="text-[10px] uppercase tracking-wider font-bold text-brand-muted block">
                    {f.label}
                  </span>
                  <p className="text-xs font-medium text-brand-charcoal break-words line-clamp-2">
                    {f.value || '—'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {children}
    </div>
  )
}
