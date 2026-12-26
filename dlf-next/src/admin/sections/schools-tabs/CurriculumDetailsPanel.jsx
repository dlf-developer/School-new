'use client'

import React from 'react'
import { BarChart3, Award, TrendingUp, Globe } from 'lucide-react'
import FieldEditor from '../../components/FieldEditor'
import CardRepeater from '../../components/CardRepeater'
import {
  dlpsCurriculumStats,
  kaushalVikasCourses,
  cbseStreamsData,
  cambridgeStages,
} from '../../../data/schools/dlps/curriculumData'
import { dlwsCurriculumStats } from '../../../data/schools/dlws/curriculumData'

function withIds(list, prefix, mapper) {
  if (!Array.isArray(list)) return []
  return list.map((item, idx) => ({ id: item?.id || `${prefix}-${idx}`, ...mapper(item) }))
}

export default function CurriculumDetailsPanel({
  schoolId,
  schoolData,
  onChangeCurriculumDetails,
}) {
  const isDLWS = schoolId === 'dlf-greater-noida'
  const details = schoolData.curriculumDetails || {}

  const stats = withIds(
    Array.isArray(details.stats) && details.stats.length > 0
      ? details.stats
      : isDLWS
      ? dlwsCurriculumStats
      : dlpsCurriculumStats,
    'curr-stat',
    (s) => ({ val: s?.val || '', label: s?.label || '', desc: s?.desc || '' })
  )

  const streams = withIds(
    Array.isArray(details.cbseStreamsData) && details.cbseStreamsData.length > 0
      ? details.cbseStreamsData
      : cbseStreamsData,
    'stream',
    (st) => ({
      stream: st?.stream || '',
      badge: st?.badge || '',
      desc: st?.desc || '',
      subjectsText: Array.isArray(st?.subjects) ? st.subjects.join('\n') : st?.subjectsText || '',
    })
  )

  const skillCourses = withIds(
    Array.isArray(details.kaushalVikasCourses) && details.kaushalVikasCourses.length > 0
      ? details.kaushalVikasCourses
      : kaushalVikasCourses,
    'skill',
    (c) => ({ title: c?.title || '', badge: c?.badge || '', desc: c?.desc || '' })
  )

  const cambridge = withIds(
    Array.isArray(details.cambridgeStages) && details.cambridgeStages.length > 0
      ? details.cambridgeStages
      : cambridgeStages,
    'camb',
    (st) => ({
      stage: st?.stage || '',
      age: st?.age || '',
      desc: st?.desc || '',
      keyPointsText: Array.isArray(st?.keyPoints) ? st.keyPoints.join('\n') : st?.keyPointsText || '',
    })
  )

  const patch = (next) => {
    onChangeCurriculumDetails({ ...details, ...next })
  }

  return (
    <div className="space-y-6">
      {/* Headline Stats Ribbon */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider border-b border-gray-200 pb-2">
          <BarChart3 className="h-4 w-4" />
          Curriculum Headline Stats Ribbon
        </div>
        <CardRepeater
          items={stats}
          onUpdate={(updated) => patch({ stats: updated })}
          title="Stats Cards"
          itemName="Stat"
          getItemSummary={(s) => `${s.val || ''} — ${s.label || ''}`}
          newItemTemplate={{ val: '', label: '', desc: '' }}
          renderItemForm={(item, _idx, updateField) => (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FieldEditor
                label="Headline Value"
                value={item.val || ''}
                onChange={(v) => updateField('val', v)}
                placeholder="e.g. 2200+"
              />
              <FieldEditor
                label="Label"
                value={item.label || ''}
                onChange={(v) => updateField('label', v)}
                placeholder="e.g. Students"
              />
              <FieldEditor
                label="Description"
                value={item.desc || ''}
                onChange={(v) => updateField('desc', v)}
              />
            </div>
          )}
        />
      </div>

      {/* DLPS-Only Advanced Pathways (Strict Isolation) */}
      {!isDLWS && (
        <>
          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider border-b border-gray-200 pb-2">
              <TrendingUp className="h-4 w-4" />
              Kaushal Vikas Courses (IX–X, DLPS Only)
            </div>
            <CardRepeater
              items={skillCourses}
              onUpdate={(updated) => patch({ kaushalVikasCourses: updated })}
              title="Skill Courses"
              itemName="Course"
              getItemSummary={(c) => `${c.title || ''} (${c.badge || ''})`}
              newItemTemplate={{ title: '', badge: '', desc: '' }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FieldEditor
                      label="Course Title"
                      value={item.title || ''}
                      onChange={(v) => updateField('title', v)}
                      className="md:col-span-2"
                    />
                    <FieldEditor
                      label="Category Badge"
                      value={item.badge || ''}
                      onChange={(v) => updateField('badge', v)}
                      placeholder="e.g. Technology"
                    />
                  </div>
                  <FieldEditor
                    label="Description"
                    type="textarea"
                    rows={2}
                    value={item.desc || ''}
                    onChange={(v) => updateField('desc', v)}
                  />
                </div>
              )}
            />
          </div>

          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider border-b border-gray-200 pb-2">
              <Award className="h-4 w-4" />
              CBSE Senior Secondary Streams (XI–XII, DLPS Only)
            </div>
            <CardRepeater
              items={streams}
              onUpdate={(updated) =>
                patch({
                  cbseStreamsData: updated.map((st) => ({
                    id: st.id,
                    stream: st.stream,
                    badge: st.badge,
                    desc: st.desc,
                    subjects: String(st.subjectsText || '')
                      .split(/\r?\n/)
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })),
                })
              }
              title="Streams"
              itemName="Stream"
              getItemSummary={(s) => s.stream || 'Untitled Stream'}
              newItemTemplate={{ stream: '', badge: '', desc: '', subjectsText: '' }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FieldEditor
                      label="Stream Title"
                      value={item.stream || ''}
                      onChange={(v) => updateField('stream', v)}
                      className="md:col-span-2"
                    />
                    <FieldEditor
                      label="Badge"
                      value={item.badge || ''}
                      onChange={(v) => updateField('badge', v)}
                    />
                  </div>
                  <FieldEditor
                    label="Description"
                    type="textarea"
                    rows={2}
                    value={item.desc || ''}
                    onChange={(v) => updateField('desc', v)}
                  />
                  <FieldEditor
                    label="Subjects (one per line)"
                    type="textarea"
                    rows={4}
                    value={item.subjectsText || ''}
                    onChange={(v) => updateField('subjectsText', v)}
                  />
                </div>
              )}
            />
          </div>

          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider border-b border-gray-200 pb-2">
              <Globe className="h-4 w-4" />
              Cambridge Pathway Stages (DLPS Only)
            </div>
            <CardRepeater
              items={cambridge}
              onUpdate={(updated) =>
                patch({
                  cambridgeStages: updated.map((st) => ({
                    id: st.id,
                    stage: st.stage,
                    age: st.age,
                    desc: st.desc,
                    keyPoints: String(st.keyPointsText || '')
                      .split(/\r?\n/)
                      .map((p) => p.trim())
                      .filter(Boolean),
                  })),
                })
              }
              title="Cambridge Stages"
              itemName="Stage"
              getItemSummary={(s) => s.stage || 'Untitled Stage'}
              newItemTemplate={{ stage: '', age: '', desc: '', keyPointsText: '' }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FieldEditor
                      label="Stage Name"
                      value={item.stage || ''}
                      onChange={(v) => updateField('stage', v)}
                      className="md:col-span-2"
                    />
                    <FieldEditor
                      label="Age Group"
                      value={item.age || ''}
                      onChange={(v) => updateField('age', v)}
                      placeholder="e.g. Ages 5 to 11"
                    />
                  </div>
                  <FieldEditor
                    label="Description"
                    type="textarea"
                    rows={2}
                    value={item.desc || ''}
                    onChange={(v) => updateField('desc', v)}
                  />
                  <FieldEditor
                    label="Key Points (one per line)"
                    type="textarea"
                    rows={3}
                    value={item.keyPointsText || ''}
                    onChange={(v) => updateField('keyPointsText', v)}
                  />
                </div>
              )}
            />
          </div>
        </>
      )}
    </div>
  )
}
