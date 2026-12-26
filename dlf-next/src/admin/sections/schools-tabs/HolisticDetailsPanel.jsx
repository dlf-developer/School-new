'use client'

import React, { useState } from 'react'
import { Layers, Trophy } from 'lucide-react'
import CustomSelect from '../../components/CustomSelect'
import FieldEditor from '../../components/FieldEditor'
import CardRepeater from '../../components/CardRepeater'
import ImageUrlPicker from '../../components/ImageUrlPicker'
import AdminModal from '../../components/AdminModal'
import SectionSummaryCard from '../../components/SectionSummaryCard'
import {
  dlpsHolisticEthos,
  dlpsSubsectionFeatures,
  dlpsSubsectionPhotos,
  dlpsCategoryThumbnails,
  dlpsAchievementsList,
} from '../../../data/schools/dlps/holisticData'
import {
  dlwsHolisticEthos,
  dlwsSubsectionFeatures,
  dlwsSubsectionPhotos,
  dlwsCategoryThumbnails,
  dlwsAchievementsList,
} from '../../../data/schools/dlws/holisticData'

const WING_OPTIONS = [
  { value: 'performingArts', label: 'Performing Arts' },
  { value: 'sports', label: 'Sports & Athletics' },
  { value: 'visualArts', label: 'Visual Arts & Design' },
  { value: 'scholastic', label: 'Scholastic Labs & Library' },
  { value: 'schoolExcursions', label: 'School Excursions' },
  { value: 'studentAchievements', label: 'Student Achievements' },
]

export default function HolisticDetailsPanel({
  schoolId,
  schoolData,
  onChangeHolisticDetails,
}) {
  const isDLWS = schoolId === 'dlf-greater-noida'
  const [activeWing, setActiveWing] = useState('performingArts')
  const [isHeaderModalOpen, setIsHeaderModalOpen] = useState(false)
  const [headerDraft, setHeaderDraft] = useState({ thumb: '', ethos: '' })

  const defaults = isDLWS
    ? {
        ethos: dlwsHolisticEthos,
        features: dlwsSubsectionFeatures,
        photos: dlwsSubsectionPhotos,
        thumbnails: dlwsCategoryThumbnails,
        achievements: dlwsAchievementsList,
      }
    : {
        ethos: dlpsHolisticEthos,
        features: dlpsSubsectionFeatures,
        photos: dlpsSubsectionPhotos,
        thumbnails: dlpsCategoryThumbnails,
        achievements: dlpsAchievementsList,
      }

  const details = schoolData.holisticDetails || {}
  const ethosMap = { ...defaults.ethos, ...(details.ethos || {}) }
  const thumbnailsMap = { ...defaults.thumbnails, ...(details.categoryThumbnails || {}) }

  const rawWingPhotos =
    Array.isArray(details.subsectionPhotos?.[activeWing])
      ? details.subsectionPhotos[activeWing]
      : defaults.photos[activeWing] || []

  const wingPhotos = rawWingPhotos.map((p, idx) => ({
    id: p?.id || `${activeWing}-photo-${idx}`,
    src: p?.src || '',
    caption: p?.caption || '',
  }))

  const rawWingFeatures =
    Array.isArray(details.subsectionFeatures?.[activeWing])
      ? details.subsectionFeatures[activeWing]
      : defaults.features[activeWing] || []

  const wingFeatureItems = rawWingFeatures.map((f, idx) => ({
    id: `${activeWing}-feat-${idx}`,
    text: typeof f === 'string' ? f : f?.text || '',
  }))

  const rawAchievements = Array.isArray(details.achievementsList)
    ? details.achievementsList
    : defaults.achievements || []

  const achievementItems = rawAchievements.map((a, idx) => ({
    id: a?.id || `hol-ach-${idx}`,
    title: a?.title || '',
    badge: a?.badge || '',
    desc: a?.desc || '',
    highlight: a?.highlight || '',
  }))

  const patch = (next) => {
    onChangeHolisticDetails({ ...details, ...next })
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
          <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider">
            <Layers className="h-4 w-4" />
            Student Life Wing Gallery &amp; Copy
          </div>
          <div className="min-w-[240px]">
            <CustomSelect
              value={activeWing}
              onChange={setActiveWing}
              options={WING_OPTIONS}
            />
          </div>
        </div>

        <SectionSummaryCard
          title="Wing Cover & Ethos"
          subtitle={WING_OPTIONS.find((w) => w.value === activeWing)?.label || activeWing}
          icon={Layers}
          thumbnail={thumbnailsMap[activeWing] || ''}
          actionLabel="Edit Cover & Ethos"
          onEdit={() => {
            setHeaderDraft({
              thumb: thumbnailsMap[activeWing] || '',
              ethos: ethosMap[activeWing] || '',
            })
            setIsHeaderModalOpen(true)
          }}
          fields={[{ label: 'Ethos Description', value: ethosMap[activeWing] || '', full: true }]}
        />

        <AdminModal
          isOpen={isHeaderModalOpen}
          onClose={() => setIsHeaderModalOpen(false)}
          isDirty={
            headerDraft.thumb !== (thumbnailsMap[activeWing] || '') ||
            headerDraft.ethos !== (ethosMap[activeWing] || '')
          }
          title={`Edit Wing Cover & Ethos — ${WING_OPTIONS.find((w) => w.value === activeWing)?.label || activeWing}`}
          size="lg"
          footer={
            <>
              <button
                type="button"
                onClick={() => setIsHeaderModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  patch({
                    categoryThumbnails: {
                      ...(details.categoryThumbnails || {}),
                      [activeWing]: headerDraft.thumb,
                    },
                    ethos: {
                      ...(details.ethos || {}),
                      [activeWing]: headerDraft.ethos,
                    },
                  })
                  setIsHeaderModalOpen(false)
                }}
                className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
              >
                Apply Changes
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <ImageUrlPicker
              label="Category Cover Thumbnail"
              value={headerDraft.thumb}
              onChange={(val) => setHeaderDraft((p) => ({ ...p, thumb: val }))}
              scope={schoolId}
              description="Displayed in the Student Life sidebar navigation and cover banner."
            />
            <FieldEditor
              label="Wing Ethos Description"
              type="textarea"
              rows={6}
              value={headerDraft.ethos}
              onChange={(val) => setHeaderDraft((p) => ({ ...p, ethos: val }))}
            />
          </div>
        </AdminModal>

        <div className="border-t border-gray-100 pt-5">
          <CardRepeater
            items={wingFeatureItems}
            onUpdate={(updated) =>
              patch({
                subsectionFeatures: {
                  ...(details.subsectionFeatures || {}),
                  [activeWing]: updated.map((item) => String(item.text || '')),
                },
              })
            }
            title="Key Highlights & Offerings"
            itemName="Highlight"
            getItemSummary={(item) => item.text || 'Empty highlight'}
            newItemTemplate={{ text: '' }}
            renderItemForm={(item, _idx, updateField) => (
              <FieldEditor
                label="Highlight Text (Title (Details))"
                value={item.text || ''}
                onChange={(v) => updateField('text', v)}
                placeholder="e.g. Dance Studio (Classical, contemporary, and folk stagecraft)."
              />
            )}
          />
        </div>

        <div className="border-t border-gray-100 pt-5">
          <CardRepeater
            items={wingPhotos}
            onUpdate={(updated) =>
              patch({
                subsectionPhotos: {
                  ...(details.subsectionPhotos || {}),
                  [activeWing]: updated,
                },
              })
            }
            title="Subsection Photo Gallery"
            itemName="Photo"
            getItemSummary={(p) => p.caption || p.src || 'Photo'}
            newItemTemplate={{ src: '', caption: '' }}
            renderItemForm={(item, _idx, updateField) => (
              <div className="space-y-4">
                <ImageUrlPicker
                  label="Photo Image"
                  value={item.src || ''}
                  onChange={(v) => updateField('src', v)}
                  scope={schoolId}
                />
                <FieldEditor
                  label="Caption"
                  value={item.caption || ''}
                  onChange={(v) => updateField('caption', v)}
                />
              </div>
            )}
          />
        </div>
      </div>

      {/* Student Achievements Highlight List */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider border-b border-gray-200 pb-2">
          <Trophy className="h-4 w-4 text-brand-gold" />
          Student Achievements Spotlight (Student Life Tab)
        </div>
        <CardRepeater
          items={achievementItems}
          onUpdate={(updated) => patch({ achievementsList: updated })}
          title="Holistic Achievements"
          itemName="Achievement"
          getItemSummary={(a) => a.title || 'Untitled Achievement'}
          newItemTemplate={{ title: '', badge: '', desc: '', highlight: '' }}
          renderItemForm={(item, _idx, updateField) => (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldEditor
                  label="Title"
                  value={item.title || ''}
                  onChange={(v) => updateField('title', v)}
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
                label="Highlight Note"
                value={item.highlight || ''}
                onChange={(v) => updateField('highlight', v)}
              />
            </div>
          )}
        />
      </div>
    </div>
  )
}
