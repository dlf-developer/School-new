'use client'

import React from 'react'
import { HeartHandshake, ShieldCheck } from 'lucide-react'
import FieldEditor from '../../components/FieldEditor'
import CardRepeater from '../../components/CardRepeater'
import CustomSelect from '../../components/CustomSelect'
import {
  counsellingPillars as defaultPillars,
  childProtectionSections as defaultCpp,
} from '../../../data/schools/dlps/counsellingData'

const ICON_OPTIONS = [
  { value: 'heart', label: 'Heart (SEL / Wellness)' },
  { value: 'award', label: 'Award (Values & Character)' },
  { value: 'shield', label: 'Shield (Safety & Cyber)' },
  { value: 'compass', label: 'Compass (Guidance & Outreach)' },
]

function inferIconKey(icon) {
  if (typeof icon === 'string' && icon) return icon
  const name = icon?.displayName || icon?.name || ''
  if (/award/i.test(name)) return 'award'
  if (/shield/i.test(name)) return 'shield'
  if (/compass/i.test(name)) return 'compass'
  return 'heart'
}

export default function CounsellingContentPanel({
  schoolData,
  onChangeCounsellingContent,
}) {
  const content = schoolData.counsellingContent || {}

  const pillarsSource =
    Array.isArray(content.pillars) && content.pillars.length > 0
      ? content.pillars
      : defaultPillars

  const pillars = pillarsSource.map((p, idx) => ({
    id: p?.id || `c-pillar-${idx}`,
    title: p?.title || '',
    desc: p?.desc || '',
    iconName: inferIconKey(p?.iconName || p?.icon),
    detailsText: Array.isArray(p?.details) ? p.details.join('\n') : p?.detailsText || '',
  }))

  const cppSource =
    Array.isArray(content.childProtectionSections) &&
    content.childProtectionSections.length > 0
      ? content.childProtectionSections
      : defaultCpp

  const cppSections = cppSource.map((s, idx) => ({
    id: s?.id || `cpp-sec-${idx}`,
    title: s?.title || '',
    desc: s?.desc || '',
    detailsText: Array.isArray(s?.details) ? s.details.join('\n') : s?.detailsText || '',
  }))

  const patch = (next) => {
    onChangeCounsellingContent({ ...content, ...next })
  }

  return (
    <div className="space-y-6">
      {/* Counselling Pillars */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider border-b border-gray-200 pb-2">
          <HeartHandshake className="h-4 w-4" />
          Counselling &amp; Wellness Pillars
        </div>
        <CardRepeater
          items={pillars}
          onUpdate={(updated) =>
            patch({
              pillars: updated.map((p) => ({
                id: p.id,
                title: p.title,
                desc: p.desc,
                iconName: p.iconName || 'heart',
                details: String(p.detailsText || '')
                  .split(/\r?\n/)
                  .map((d) => d.trim())
                  .filter(Boolean),
              })),
            })
          }
          title="Pillars"
          itemName="Pillar"
          getItemSummary={(p) => p.title || 'Untitled Pillar'}
          newItemTemplate={{
            title: '',
            desc: '',
            iconName: 'heart',
            detailsText: '',
          }}
          renderItemForm={(item, _idx, updateField) => (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldEditor
                  label="Pillar Title"
                  value={item.title || ''}
                  onChange={(v) => updateField('title', v)}
                  className="md:col-span-2"
                />
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-brand-charcoal">
                    Icon
                  </label>
                  <CustomSelect
                    value={item.iconName || 'heart'}
                    onChange={(v) => updateField('iconName', v)}
                    options={ICON_OPTIONS}
                  />
                </div>
              </div>
              <FieldEditor
                label="Description"
                type="textarea"
                rows={2}
                value={item.desc || ''}
                onChange={(v) => updateField('desc', v)}
              />
              <FieldEditor
                label="Bullet Points (one per line)"
                type="textarea"
                rows={3}
                value={item.detailsText || ''}
                onChange={(v) => updateField('detailsText', v)}
              />
            </div>
          )}
        />
      </div>

      {/* Child Protection Policy Sections */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider border-b border-gray-200 pb-2">
          <ShieldCheck className="h-4 w-4" />
          Child Protection Policy (CPP) Sections
        </div>
        <CardRepeater
          items={cppSections}
          onUpdate={(updated) =>
            patch({
              childProtectionSections: updated.map((s) => ({
                id: s.id,
                title: s.title,
                desc: s.desc,
                details: String(s.detailsText || '')
                  .split(/\r?\n/)
                  .map((d) => d.trim())
                  .filter(Boolean),
              })),
            })
          }
          title="Policy Sections"
          itemName="Section"
          getItemSummary={(s) => s.title || 'Untitled Section'}
          newItemTemplate={{ title: '', desc: '', detailsText: '' }}
          renderItemForm={(item, _idx, updateField) => (
            <div className="space-y-4">
              <FieldEditor
                label="Section Heading"
                value={item.title || ''}
                onChange={(v) => updateField('title', v)}
              />
              <FieldEditor
                label="Summary Paragraph"
                type="textarea"
                rows={2}
                value={item.desc || ''}
                onChange={(v) => updateField('desc', v)}
              />
              <FieldEditor
                label="Policy Clauses (one per line)"
                type="textarea"
                rows={4}
                value={item.detailsText || ''}
                onChange={(v) => updateField('detailsText', v)}
              />
            </div>
          )}
        />
      </div>
    </div>
  )
}
