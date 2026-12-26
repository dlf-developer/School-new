'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useSiteData } from '../../hooks/useSiteData'
import FieldEditor from '../components/FieldEditor'
import CustomSelect from '../components/CustomSelect'
import CardRepeater from '../components/CardRepeater'
import ImageUrlPicker from '../components/ImageUrlPicker'
import SaveBar from '../components/SaveBar'
import AdminModal from '../components/AdminModal'
import SectionSummaryCard from '../components/SectionSummaryCard'
import {
  School,
  Settings,
  Image as ImageIcon,
  HelpCircle,
  BookOpen,
  Layers,
  Palette,
  UserCheck,
  FileText,
  Link2,
  HeartHandshake,
} from 'lucide-react'
import { useFeedback } from '../context/FeedbackContext'
import { isSafeUrl } from '../../lib/url-validation'
import AdmissionsDetailsPanel from './schools-tabs/AdmissionsDetailsPanel'
import CurriculumDetailsPanel from './schools-tabs/CurriculumDetailsPanel'
import HolisticDetailsPanel from './schools-tabs/HolisticDetailsPanel'
import CounsellingContentPanel from './schools-tabs/CounsellingContentPanel'

function toStableCampusItems(images, nonce) {
  if (!Array.isArray(images)) return []
  return images.map((url, idx) => ({
    id: `campus-${nonce}-${idx}`,
    url: typeof url === 'string' ? url : url?.url || '',
  }))
}

export default function SchoolsEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const {
    schools,
    saveSchoolFull,
    resetSchoolFull,
    setSectionDirty,
    lastSavedMap,
  } = useSiteData()

  const userScope = currentUser?.schoolScope || 'all'
  const isScoped =
    currentUser?.role !== 'superadmin' && ['dlf-sahibabad', 'dlf-greater-noida'].includes(userScope)

  const [selectedSchoolId, setSelectedSchoolId] = useState(isScoped ? userScope : 'dlf-sahibabad')
  const [schoolData, setSchoolData] = useState(null)
  const [campusImageItems, setCampusImageItems] = useState([])
  const [activeTab, setActiveTab] = useState('general')
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(null)
  const loadedSchoolIdRef = useRef(null)
  const itemNonceRef = useRef(0)

  // Modal state for single-object edit sections
  // 'general' | 'theme' | 'hero' | 'leadership' | 'admissionsGuide' | 'curriculumInfo' | 'campusSummary' | 'holisticDesc' | 'counsellingConfig' | null
  const [editModalKey, setEditModalKey] = useState(null)
  const [modalDraft, setModalDraft] = useState({})
  const [modalBaseline, setModalBaseline] = useState('')

  useEffect(() => {
    const sourceSchool = schools[selectedSchoolId]
    if (!sourceSchool) return
    const branchChanged = loadedSchoolIdRef.current !== selectedSchoolId
    if (branchChanged || !isDirty) {
      loadedSchoolIdRef.current = selectedSchoolId
      itemNonceRef.current += 1
      const cloned = JSON.parse(JSON.stringify(sourceSchool))
      setSchoolData(cloned)
      setCampusImageItems(toStableCampusItems(cloned.campus?.images, itemNonceRef.current))
      setLastSavedAt(lastSavedMap?.[`school:${selectedSchoolId}`] || null)
      if (branchChanged) {
        setIsDirty(false)
        setSaveError('')
      }
    }
  }, [selectedSchoolId, schools, isDirty, lastSavedMap])

  useEffect(() => {
    setSectionDirty('schools', isDirty)
    return () => setSectionDirty('schools', false)
  }, [isDirty, setSectionDirty])

  if (!schoolData) {
    return <div className="text-brand-muted text-sm py-8">Loading school database...</div>
  }

  const markDirty = () => {
    setIsDirty(true)
    setSaveError('')
  }

  const handleFieldChange = (field, value) => {
    setSchoolData((prev) => ({ ...prev, [field]: value }))
    markDirty()
  }

  const openSectionModal = (key, initialDraft) => {
    const cloned = JSON.parse(JSON.stringify(initialDraft || {}))
    setModalDraft(cloned)
    setModalBaseline(JSON.stringify(cloned))
    setEditModalKey(key)
  }

  const closeSectionModal = () => {
    setEditModalKey(null)
    setModalDraft({})
    setModalBaseline('')
  }

  const isModalDirty = Boolean(editModalKey) && JSON.stringify(modalDraft) !== modalBaseline

  const applySectionModal = () => {
    setSchoolData((prev) => {
      if (editModalKey === 'general') {
        return { ...prev, ...modalDraft }
      }
      if (editModalKey === 'theme') {
        return { ...prev, theme: { ...(prev.theme || {}), ...modalDraft } }
      }
      if (editModalKey === 'hero') {
        return { ...prev, hero: { ...(prev.hero || {}), ...modalDraft } }
      }
      if (editModalKey === 'leadership') {
        return {
          ...prev,
          principalDesk: { ...(prev.principalDesk || {}), ...(modalDraft.principalDesk || {}) },
          leadership: { ...(prev.leadership || {}), ...(modalDraft.leadership || {}) },
        }
      }
      if (editModalKey === 'admissionsGuide') {
        return { ...prev, admissions: { ...(prev.admissions || {}), guide: modalDraft.guide } }
      }
      if (editModalKey === 'curriculumInfo') {
        return { ...prev, curriculum: { ...(prev.curriculum || {}), info: modalDraft.info } }
      }
      if (editModalKey === 'campusSummary') {
        return { ...prev, campus: { ...(prev.campus || {}), description: modalDraft.description } }
      }
      if (editModalKey === 'holisticDesc') {
        return {
          ...prev,
          holistic: {
            ...(prev.holistic || {}),
            performingArts: modalDraft.performingArts,
            sports: modalDraft.sports,
          },
        }
      }
      if (editModalKey === 'counsellingConfig') {
        return {
          ...prev,
          counselling: {
            ...(prev.counselling || {}),
            showFullContent: Boolean(modalDraft.showFullContent),
            subtitle: modalDraft.subtitle,
          },
        }
      }
      return prev
    })
    markDirty()
    closeSectionModal()
  }

  const handleSave = async () => {
    const regUrl = String(schoolData?.admissionsDetails?.registrationUrl || '').trim()
    if (regUrl && !isSafeUrl(regUrl, { allowRelative: false })) {
      setSaveError('Admissions Registration Form URL must start with http:// or https://.')
      toast.error('Admissions Registration Form URL is invalid.')
      setActiveTab('admissions')
      return
    }
    try {
      setIsSaving(true)
      setSaveError('')
      const payload = {
        ...schoolData,
        campus: {
          ...schoolData.campus,
          images: campusImageItems.map((item) => item.url),
        },
      }
      const res = await saveSchoolFull(selectedSchoolId, payload)
      if (res?.data !== undefined) {
        const cloned = JSON.parse(JSON.stringify(res.data))
        setSchoolData(cloned)
        itemNonceRef.current += 1
        setCampusImageItems(toStableCampusItems(cloned.campus?.images, itemNonceRef.current))
      }
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success(`Saved ${schoolData.name} changes.`)
    } catch (err) {
      setSaveError(err.message || 'Failed to save branch updates.')
      toast.error(err.message || 'Failed to save branch updates.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: `Reset ${schoolData.name}?`,
      message:
        'Restore all parameters for this school branch back to defaults? This overwrites saved edits.',
      confirmLabel: 'Reset Branch',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      setSaveError('')
      const res = await resetSchoolFull(selectedSchoolId)
      if (res?.data !== undefined) {
        const cloned = JSON.parse(JSON.stringify(res.data))
        setSchoolData(cloned)
        itemNonceRef.current += 1
        setCampusImageItems(toStableCampusItems(cloned.campus?.images, itemNonceRef.current))
      }
      setLastSavedAt(res?.savedAt || new Date())
      setIsDirty(false)
      toast.success(`${schoolData.name} reset to defaults.`)
    } catch (err) {
      setSaveError(err.message || 'Failed to reset branch defaults.')
      toast.error(err.message || 'Failed to reset branch defaults.')
    } finally {
      setIsSaving(false)
    }
  }

  const subTabs = [
    { id: 'general', label: 'General Info', icon: Settings },
    { id: 'theme', label: 'Theme Colors', icon: Palette },
    { id: 'hero', label: 'Hero Banner', icon: ImageIcon },
    { id: 'leadership', label: 'Leadership & Desk', icon: UserCheck },
    { id: 'admissions', label: 'Admissions', icon: HelpCircle },
    { id: 'curriculum', label: 'Curriculum & Campus', icon: BookOpen },
    { id: 'holistic', label: 'Holistic & Sports', icon: Layers },
    { id: 'editorials', label: 'Editorials', icon: FileText },
    { id: 'usefulLinks', label: 'Useful Links', icon: Link2 },
    { id: 'counselling', label: 'Counselling', icon: HeartHandshake },
  ]

  const modalMetaMap = {
    general: { title: 'Edit School Metadata', size: 'lg' },
    theme: { title: 'Edit Branch Theme Colors', size: 'lg' },
    hero: { title: 'Edit Hero Banner', size: 'xl' },
    leadership: { title: 'Edit Principal / School Head Desk', size: 'xl' },
    admissionsGuide: { title: 'Edit Admissions Guide Statement', size: 'md' },
    curriculumInfo: { title: 'Edit Curriculum Overview', size: 'md' },
    campusSummary: { title: 'Edit Campus Tour Summary', size: 'md' },
    holisticDesc: { title: 'Edit Performing Arts & Sports Descriptions', size: 'lg' },
    counsellingConfig: { title: 'Edit Counselling Page Settings', size: 'md' },
  }

  return (
    <div className="space-y-6 pb-28">
      {/* School Picker Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-200 gap-4">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <School className="h-5 w-5 text-brand-greenDeep" />
            Branch Schools Editor
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Review branch summaries and lists; click Edit or Add on any card to open its modal.
          </p>
        </div>

        <div className="flex items-center gap-3 min-w-[280px]">
          <span className="text-xs text-brand-muted font-semibold uppercase tracking-wider shrink-0">
            Branch:
          </span>
          <CustomSelect
            className="flex-1"
            value={selectedSchoolId}
            disabled={isScoped}
            onChange={async (val) => {
              if (val === selectedSchoolId) return
              if (isDirty) {
                const ok = await confirm({
                  title: 'Switch Branch?',
                  message: 'You have unsaved changes. Switching branches will discard them.',
                  confirmLabel: 'Switch Branch',
                  cancelLabel: 'Keep Editing',
                  tone: 'danger',
                })
                if (!ok) return
              }
              setSelectedSchoolId(val)
            }}
            options={[
              { value: 'dlf-sahibabad', label: 'DLF Public School, Sahibabad' },
              { value: 'dlf-greater-noida', label: 'DLF World School, Greater Noida' },
            ].filter((opt) => !isScoped || opt.value === userScope)}
          />
        </div>
      </div>

      {/* Editor Sub-tab Navigation */}
      <div className="flex border-b border-gray-200 overflow-x-auto gap-2 py-2 scrollbar-none">
        {subTabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors border whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-brand-greenDeep border-brand-greenDeep text-white shadow-sm'
                  : 'border-transparent text-brand-muted hover:text-brand-charcoal hover:bg-brand-greenDeep/5'
              }`}
              type="button"
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Panels */}
      <div className="space-y-6">
        {activeTab === 'general' && (
          <SectionSummaryCard
            title="School Metadata"
            subtitle="Core identity shown in mega menus and school headers."
            icon={Settings}
            thumbnail={schoolData.coverImage || ''}
            badge={schoolData.active ? 'Active' : 'Inactive'}
            badgeTone={schoolData.active ? 'success' : 'warning'}
            actionLabel="Edit Info"
            onEdit={() =>
              openSectionModal('general', {
                name: schoolData.name || '',
                shortLocation: schoolData.shortLocation || '',
                cbseInfo: schoolData.cbseInfo || '',
                phone: schoolData.phone || '',
                active: schoolData.active !== false,
                coverImage: schoolData.coverImage || '',
              })
            }
            fields={[
              { label: 'Full School Name', value: schoolData.name },
              { label: 'Location Tag', value: schoolData.shortLocation },
              { label: 'Accreditation / Tagline', value: schoolData.cbseInfo },
              { label: 'Contact Phone', value: schoolData.phone },
            ]}
          />
        )}

        {activeTab === 'theme' && (
          <SectionSummaryCard
            title="Theme Customization"
            subtitle="Tailwind classes and accent hex tokens for this branch."
            icon={Palette}
            actionLabel="Edit Theme"
            onEdit={() =>
              openSectionModal('theme', {
                primary: schoolData.theme?.primary || '',
                vibrant: schoolData.theme?.vibrant || '',
                accent: schoolData.theme?.accent || '',
                accentHex: schoolData.theme?.accentHex || '',
                cardBg: schoolData.theme?.cardBg || '',
              })
            }
            fields={[
              { label: 'Primary Class', value: schoolData.theme?.primary },
              { label: 'Vibrant Class', value: schoolData.theme?.vibrant },
              { label: 'Accent Class', value: schoolData.theme?.accent },
            ]}
          >
            <div className="flex flex-wrap gap-3 pt-1">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-gray-200 bg-brand-bg text-xs">
                <span
                  className="w-4 h-4 rounded-full border border-black/10"
                  style={{ backgroundColor: schoolData.theme?.accentHex || '#C59B27' }}
                />
                <span className="font-mono text-[11px]">
                  Accent: {schoolData.theme?.accentHex || '—'}
                </span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-gray-200 bg-brand-bg text-xs">
                <span
                  className="w-4 h-4 rounded-full border border-black/10"
                  style={{ backgroundColor: schoolData.theme?.cardBg || '#1b3518' }}
                />
                <span className="font-mono text-[11px]">
                  Card BG: {schoolData.theme?.cardBg || '—'}
                </span>
              </div>
            </div>
          </SectionSummaryCard>
        )}

        {activeTab === 'hero' && (
          <div className="space-y-6">
            <SectionSummaryCard
              title="Hero Banner"
              subtitle="Main homepage banner image, legacy badge, 3-line headline, and subtitle."
              icon={ImageIcon}
              thumbnail={schoolData.hero?.image || ''}
              actionLabel="Edit Hero"
              onEdit={() =>
                openSectionModal('hero', {
                  image: schoolData.hero?.image || '',
                  legacy: schoolData.hero?.legacy || '',
                  subtitle: schoolData.hero?.subtitle || '',
                  titleLine1: schoolData.hero?.titleLine1 || '',
                  italicWord1: schoolData.hero?.italicWord1 || '',
                  titleLine2: schoolData.hero?.titleLine2 || '',
                  underlineWord: schoolData.hero?.underlineWord || '',
                  titleLine3: schoolData.hero?.titleLine3 || '',
                  vibrantWord: schoolData.hero?.vibrantWord || '',
                })
              }
              fields={[
                { label: 'Legacy Badge', value: schoolData.hero?.legacy },
                {
                  label: '3-Line Title',
                  value: [
                    `${schoolData.hero?.titleLine1 || ''} ${schoolData.hero?.italicWord1 || ''}`.trim(),
                    `${schoolData.hero?.titleLine2 || ''} ${schoolData.hero?.underlineWord || ''}`.trim(),
                    `${schoolData.hero?.titleLine3 || ''} ${schoolData.hero?.vibrantWord || ''}`.trim(),
                  ]
                    .filter(Boolean)
                    .join(' / '),
                  full: true,
                },
                { label: 'Subtitle', value: schoolData.hero?.subtitle, full: true },
              ]}
            />

            <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
              <CardRepeater
                items={schoolData.hero?.stats || []}
                onUpdate={(updatedStats) => {
                  setSchoolData((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, stats: updatedStats },
                  }))
                  markDirty()
                }}
                title="Hero Accolade Indicators (Strip)"
                itemName="Stat Item"
                getItemSummary={(s) => `${s.value || ''} — ${s.label || ''}`}
                newItemTemplate={{ value: '100%', label: 'Metric Indicator' }}
                renderItemForm={(item, _index, updateField) => (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FieldEditor
                      label="Key Value"
                      value={item.value}
                      onChange={(val) => updateField('value', val)}
                      placeholder="e.g. Ranked #1"
                    />
                    <FieldEditor
                      label="Stat Label Description"
                      value={item.label}
                      onChange={(val) => updateField('label', val)}
                      placeholder="e.g. In Ghaziabad Board Exams"
                    />
                  </div>
                )}
              />
            </div>
          </div>
        )}

        {activeTab === 'leadership' && (
          <SectionSummaryCard
            title="Principal / School Head Profile & Desk"
            subtitle="Portrait, faculty assembly image, featured quote, and leadership vision."
            icon={UserCheck}
            thumbnail={schoolData.principalDesk?.image || ''}
            actionLabel="Edit Leadership"
            onEdit={() =>
              openSectionModal('leadership', {
                principalDesk: {
                  image: schoolData.principalDesk?.image || '',
                  leaderName: schoolData.principalDesk?.leaderName || '',
                  designation: schoolData.principalDesk?.designation || '',
                  title: schoolData.principalDesk?.title || '',
                  quote: schoolData.principalDesk?.quote || '',
                },
                leadership: {
                  assemblyImage: schoolData.leadership?.assemblyImage || '',
                  vision: schoolData.leadership?.vision || '',
                },
              })
            }
            fields={[
              { label: 'Leader Name', value: schoolData.principalDesk?.leaderName },
              { label: 'Designation', value: schoolData.principalDesk?.designation },
              { label: 'Desk Title', value: schoolData.principalDesk?.title },
              { label: 'Featured Quote', value: schoolData.principalDesk?.quote, full: true },
              { label: 'Leadership Vision', value: schoolData.leadership?.vision, full: true },
            ]}
          />
        )}

        {activeTab === 'admissions' && (
          <div className="space-y-6">
            <SectionSummaryCard
              title="Admissions Guide Statement"
              subtitle="Introductory copy shown on the admissions page."
              icon={HelpCircle}
              actionLabel="Edit Guide"
              onEdit={() =>
                openSectionModal('admissionsGuide', {
                  guide: schoolData.admissions?.guide || '',
                })
              }
              fields={[{ label: 'Statement', value: schoolData.admissions?.guide, full: true }]}
            />

            <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
              <CardRepeater
                items={schoolData.admissions?.steps || []}
                onUpdate={(updatedSteps) => {
                  setSchoolData((prev) => ({
                    ...prev,
                    admissions: { ...prev.admissions, steps: updatedSteps },
                  }))
                  markDirty()
                }}
                title="Admissions Step Guidelines"
                itemName="Admission Step"
                newItemTemplate={{
                  title: 'Online Enrollment Step',
                  desc: 'Process details instruction...',
                }}
                renderItemForm={(item, _index, updateField) => (
                  <div className="space-y-4">
                    <FieldEditor
                      label="Step Title"
                      value={item.title}
                      onChange={(val) => updateField('title', val)}
                      placeholder="e.g. Document Upload"
                    />
                    <FieldEditor
                      label="Detailed Guidelines Instruction"
                      type="textarea"
                      value={item.desc}
                      onChange={(val) => updateField('desc', val)}
                      rows={3}
                    />
                  </div>
                )}
              />
            </div>

            <AdmissionsDetailsPanel
              schoolId={selectedSchoolId}
              schoolData={schoolData}
              onChangeAdmissionsDetails={(next) => handleFieldChange('admissionsDetails', next)}
              onChangeFeeStructure={(next) => handleFieldChange('feeStructure', next)}
            />
          </div>
        )}

        {activeTab === 'curriculum' && (
          <div className="space-y-6">
            <SectionSummaryCard
              title="Curriculum Overview Statement"
              subtitle="High-level curriculum summary shown above academic stages."
              icon={BookOpen}
              actionLabel="Edit Overview"
              onEdit={() =>
                openSectionModal('curriculumInfo', {
                  info: schoolData.curriculum?.info || '',
                })
              }
              fields={[{ label: 'Curriculum Summary', value: schoolData.curriculum?.info, full: true }]}
            />

            <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
              <CardRepeater
                items={schoolData.curriculum?.stages || []}
                onUpdate={(updatedStages) => {
                  setSchoolData((prev) => ({
                    ...prev,
                    curriculum: { ...prev.curriculum, stages: updatedStages },
                  }))
                  markDirty()
                }}
                title="Academic Stages / Classes"
                itemName="Academic Stage"
                newItemTemplate={{
                  title: 'Stage (e.g. Primary Years)',
                  desc: 'Stage curriculum detail description...',
                }}
                renderItemForm={(item, _index, updateField) => (
                  <div className="space-y-4">
                    <FieldEditor
                      label="Academic Stage Label"
                      value={item.title}
                      onChange={(val) => updateField('title', val)}
                    />
                    <FieldEditor
                      label="Pedagogy & Subjects Description"
                      type="textarea"
                      value={item.desc}
                      onChange={(val) => updateField('desc', val)}
                      rows={3}
                    />
                  </div>
                )}
              />
            </div>

            <SectionSummaryCard
              title="Campus Tour Summary"
              subtitle="Summary copy for the campus infrastructure showcase."
              icon={ImageIcon}
              actionLabel="Edit Summary"
              onEdit={() =>
                openSectionModal('campusSummary', {
                  description: schoolData.campus?.description || '',
                })
              }
              fields={[{ label: 'Description', value: schoolData.campus?.description, full: true }]}
            />

            <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
              <CardRepeater
                items={campusImageItems}
                onUpdate={(updatedItems) => {
                  setCampusImageItems(updatedItems)
                  markDirty()
                }}
                title="Campus Infrastructure Gallery"
                itemName="Campus Photo"
                newItemTemplate={{ url: '/media/images/home-hero.webp' }}
                renderItemForm={(item, _index, updateField) => (
                  <ImageUrlPicker
                    label="Infrastructure Photo URL"
                    value={item.url}
                    onChange={(val) => updateField('url', val)}
                    scope={selectedSchoolId}
                    description="Enter media path or pick from Media Library"
                  />
                )}
              />
            </div>

            <CurriculumDetailsPanel
              schoolId={selectedSchoolId}
              schoolData={schoolData}
              onChangeCurriculumDetails={(next) => handleFieldChange('curriculumDetails', next)}
            />
          </div>
        )}

        {activeTab === 'holistic' && (
          <div className="space-y-6">
            <SectionSummaryCard
              title="Holistic Development & Sports Wing Summary"
              subtitle="Overview copy for performing arts and sports facilities."
              icon={Layers}
              actionLabel="Edit Descriptions"
              onEdit={() =>
                openSectionModal('holisticDesc', {
                  performingArts: schoolData.holistic?.performingArts || '',
                  sports: schoolData.holistic?.sports || '',
                })
              }
              fields={[
                { label: 'Performing Arts', value: schoolData.holistic?.performingArts, full: true },
                { label: 'Sports & Athletics', value: schoolData.holistic?.sports, full: true },
              ]}
            />

            <HolisticDetailsPanel
              schoolId={selectedSchoolId}
              schoolData={schoolData}
              onChangeHolisticDetails={(next) => handleFieldChange('holisticDetails', next)}
            />
          </div>
        )}

        {activeTab === 'editorials' && (
          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
            <CardRepeater
              items={schoolData.editorials || []}
              onUpdate={(updated) => handleFieldChange('editorials', updated)}
              title="Editorial Articles"
              itemName="Editorial"
              modalSize="xl"
              newItemTemplate={{
                title: '',
                author: '',
                date: '',
                readTime: '5 min read',
                summary: '',
                quote: '',
                body: '',
              }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FieldEditor label="Title" value={item.title} onChange={(v) => updateField('title', v)} />
                    <FieldEditor label="Author" value={item.author} onChange={(v) => updateField('author', v)} />
                    <FieldEditor label="Date" value={item.date} onChange={(v) => updateField('date', v)} />
                    <FieldEditor label="Read Time" value={item.readTime} onChange={(v) => updateField('readTime', v)} />
                  </div>
                  <FieldEditor label="Summary" type="textarea" rows={2} value={item.summary} onChange={(v) => updateField('summary', v)} />
                  <FieldEditor label="Highlighted Quote" value={item.quote} onChange={(v) => updateField('quote', v)} />
                  <FieldEditor label="Full Article Body" type="textarea" rows={5} value={item.body} onChange={(v) => updateField('body', v)} />
                </div>
              )}
            />
          </div>
        )}

        {activeTab === 'usefulLinks' && (
          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6">
            <CardRepeater
              items={schoolData.usefulLinks || []}
              onUpdate={(updated) => handleFieldChange('usefulLinks', updated)}
              title="Useful Portal Links"
              itemName="Link"
              newItemTemplate={{
                label: '',
                desc: '',
                url: 'https://',
                image: '',
                favicon: '',
                fallbackInitial: 'L',
                fallbackBg: '#1a5c38',
              }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FieldEditor label="Label" value={item.label} onChange={(v) => updateField('label', v)} />
                    <FieldEditor label="Destination URL" value={item.url} onChange={(v) => updateField('url', v)} />
                  </div>
                  <FieldEditor label="Description" type="textarea" rows={2} value={item.desc} onChange={(v) => updateField('desc', v)} />
                  <ImageUrlPicker
                    label="Card Background Image"
                    value={item.image || ''}
                    onChange={(v) => updateField('image', v)}
                    scope={selectedSchoolId}
                  />
                </div>
              )}
            />
          </div>
        )}

        {activeTab === 'counselling' && (
          <div className="space-y-6">
            <SectionSummaryCard
              title="Counselling & Wellness Page Settings"
              subtitle="Control whether full counselling content is live or displays the Under Progress notice."
              icon={HeartHandshake}
              badge={schoolData.counselling?.showFullContent ? 'Published' : 'Under Progress'}
              badgeTone={schoolData.counselling?.showFullContent ? 'success' : 'warning'}
              actionLabel="Edit Settings"
              onEdit={() =>
                openSectionModal('counsellingConfig', {
                  showFullContent: Boolean(schoolData.counselling?.showFullContent),
                  subtitle: schoolData.counselling?.subtitle || '',
                })
              }
              fields={[{ label: 'Page Subtitle', value: schoolData.counselling?.subtitle, full: true }]}
            />

            <CounsellingContentPanel
              schoolData={schoolData}
              onChangeCounsellingContent={(next) => handleFieldChange('counsellingContent', next)}
            />
          </div>
        )}
      </div>

      {/* Unified Edit Modal for Single-Object Sections */}
      <AdminModal
        isOpen={Boolean(editModalKey)}
        onClose={closeSectionModal}
        isDirty={isModalDirty}
        title={modalMetaMap[editModalKey]?.title || 'Edit Section'}
        subtitle="Changes apply to your draft. Click Save Changes at the bottom to persist to MongoDB."
        size={modalMetaMap[editModalKey]?.size || 'lg'}
        footer={
          <>
            <button
              type="button"
              onClick={closeSectionModal}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applySectionModal}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              Apply Changes
            </button>
          </>
        }
      >
        {editModalKey === 'general' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldEditor
                label="Full School Name"
                value={modalDraft.name || ''}
                onChange={(v) => setModalDraft((p) => ({ ...p, name: v }))}
              />
              <FieldEditor
                label="Location Tag"
                value={modalDraft.shortLocation || ''}
                onChange={(v) => setModalDraft((p) => ({ ...p, shortLocation: v }))}
              />
              <FieldEditor
                label="Accreditation / Tagline"
                value={modalDraft.cbseInfo || ''}
                onChange={(v) => setModalDraft((p) => ({ ...p, cbseInfo: v }))}
              />
              <FieldEditor
                label="Contact Phone"
                value={modalDraft.phone || ''}
                onChange={(v) => setModalDraft((p) => ({ ...p, phone: v }))}
              />
            </div>
            <FieldEditor
              label="Status in Mega Menu"
              type="select"
              options={[
                { label: 'Active (Show in Nav Menu)', value: 'true' },
                { label: 'Inactive (Hide from Nav Menu)', value: 'false' },
              ]}
              value={String(Boolean(modalDraft.active))}
              onChange={(v) => setModalDraft((p) => ({ ...p, active: v === 'true' }))}
            />
            <ImageUrlPicker
              label="Nav Header Hover Cover Image"
              value={modalDraft.coverImage || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, coverImage: v }))}
              scope={selectedSchoolId}
            />
          </div>
        )}

        {editModalKey === 'theme' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldEditor
                label="Primary Color Class"
                value={modalDraft.primary || ''}
                onChange={(v) => setModalDraft((p) => ({ ...p, primary: v }))}
              />
              <FieldEditor
                label="Vibrant Highlight Color Class"
                value={modalDraft.vibrant || ''}
                onChange={(v) => setModalDraft((p) => ({ ...p, vibrant: v }))}
              />
              <FieldEditor
                label="Accent Highlight Class"
                value={modalDraft.accent || ''}
                onChange={(v) => setModalDraft((p) => ({ ...p, accent: v }))}
              />
              <FieldEditor
                label="Accent Hex Code"
                value={modalDraft.accentHex || ''}
                onChange={(v) => setModalDraft((p) => ({ ...p, accentHex: v }))}
              />
            </div>
            <FieldEditor
              label="Card Background Color Hex"
              value={modalDraft.cardBg || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, cardBg: v }))}
            />
          </div>
        )}

        {editModalKey === 'hero' && (
          <div className="space-y-4">
            <ImageUrlPicker
              label="Hero Background Image"
              value={modalDraft.image || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, image: v }))}
              scope={selectedSchoolId}
            />
            <FieldEditor
              label="Accolade Legacy Badge Text"
              value={modalDraft.legacy || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, legacy: v }))}
            />
            <FieldEditor
              label="Hero Text Subtitle"
              type="textarea"
              rows={3}
              value={modalDraft.subtitle || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, subtitle: v }))}
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-gray-100 pt-4">
              <div className="space-y-3 bg-brand-bg/60 p-3.5 rounded-xl border border-gray-200">
                <span className="text-[10px] font-bold text-brand-muted uppercase">Line 1</span>
                <FieldEditor label="Prefix Word" value={modalDraft.titleLine1 || ''} onChange={(v) => setModalDraft((p) => ({ ...p, titleLine1: v }))} />
                <FieldEditor label="Italic Accent" value={modalDraft.italicWord1 || ''} onChange={(v) => setModalDraft((p) => ({ ...p, italicWord1: v }))} />
              </div>
              <div className="space-y-3 bg-brand-bg/60 p-3.5 rounded-xl border border-gray-200">
                <span className="text-[10px] font-bold text-brand-muted uppercase">Line 2</span>
                <FieldEditor label="Prefix Word" value={modalDraft.titleLine2 || ''} onChange={(v) => setModalDraft((p) => ({ ...p, titleLine2: v }))} />
                <FieldEditor label="Underlined Accent" value={modalDraft.underlineWord || ''} onChange={(v) => setModalDraft((p) => ({ ...p, underlineWord: v }))} />
              </div>
              <div className="space-y-3 bg-brand-bg/60 p-3.5 rounded-xl border border-gray-200">
                <span className="text-[10px] font-bold text-brand-muted uppercase">Line 3</span>
                <FieldEditor label="Prefix Word" value={modalDraft.titleLine3 || ''} onChange={(v) => setModalDraft((p) => ({ ...p, titleLine3: v }))} />
                <FieldEditor label="Vibrant Accent" value={modalDraft.vibrantWord || ''} onChange={(v) => setModalDraft((p) => ({ ...p, vibrantWord: v }))} />
              </div>
            </div>
          </div>
        )}

        {editModalKey === 'leadership' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ImageUrlPicker
                label="Leader Portrait Image"
                value={modalDraft.principalDesk?.image || ''}
                onChange={(v) =>
                  setModalDraft((p) => ({
                    ...p,
                    principalDesk: { ...(p.principalDesk || {}), image: v },
                  }))
                }
                scope={selectedSchoolId}
              />
              <ImageUrlPicker
                label="Faculty Assembly Showcase Image"
                value={modalDraft.leadership?.assemblyImage || ''}
                onChange={(v) =>
                  setModalDraft((p) => ({
                    ...p,
                    leadership: { ...(p.leadership || {}), assemblyImage: v },
                  }))
                }
                scope={selectedSchoolId}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FieldEditor
                label="Leader Full Name"
                value={modalDraft.principalDesk?.leaderName || ''}
                onChange={(v) =>
                  setModalDraft((p) => ({
                    ...p,
                    principalDesk: { ...(p.principalDesk || {}), leaderName: v },
                  }))
                }
              />
              <FieldEditor
                label="Designation"
                value={modalDraft.principalDesk?.designation || ''}
                onChange={(v) =>
                  setModalDraft((p) => ({
                    ...p,
                    principalDesk: { ...(p.principalDesk || {}), designation: v },
                  }))
                }
              />
              <FieldEditor
                label="Desk Section Title"
                value={modalDraft.principalDesk?.title || ''}
                onChange={(v) =>
                  setModalDraft((p) => ({
                    ...p,
                    principalDesk: { ...(p.principalDesk || {}), title: v },
                  }))
                }
              />
            </div>
            <FieldEditor
              label="Featured Quote"
              type="textarea"
              rows={3}
              value={modalDraft.principalDesk?.quote || ''}
              onChange={(v) =>
                setModalDraft((p) => ({
                  ...p,
                  principalDesk: { ...(p.principalDesk || {}), quote: v },
                }))
              }
            />
            <FieldEditor
              label="Leadership Vision Summary"
              type="textarea"
              rows={4}
              value={modalDraft.leadership?.vision || ''}
              onChange={(v) =>
                setModalDraft((p) => ({
                  ...p,
                  leadership: { ...(p.leadership || {}), vision: v },
                }))
              }
            />
          </div>
        )}

        {editModalKey === 'admissionsGuide' && (
          <FieldEditor
            label="Admissions Brief Guide Statement"
            type="textarea"
            rows={5}
            value={modalDraft.guide || ''}
            onChange={(v) => setModalDraft({ guide: v })}
          />
        )}

        {editModalKey === 'curriculumInfo' && (
          <FieldEditor
            label="Curriculum Brief Highlights Statement"
            type="textarea"
            rows={5}
            value={modalDraft.info || ''}
            onChange={(v) => setModalDraft({ info: v })}
          />
        )}

        {editModalKey === 'campusSummary' && (
          <FieldEditor
            label="Campus Tour Summary Statement"
            type="textarea"
            rows={5}
            value={modalDraft.description || ''}
            onChange={(v) => setModalDraft({ description: v })}
          />
        )}

        {editModalKey === 'holisticDesc' && (
          <div className="space-y-4">
            <FieldEditor
              label="Performing Arts Arena Description"
              type="textarea"
              rows={5}
              value={modalDraft.performingArts || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, performingArts: v }))}
            />
            <FieldEditor
              label="Sports & Athletics Infrastructure Description"
              type="textarea"
              rows={5}
              value={modalDraft.sports || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, sports: v }))}
            />
          </div>
        )}

        {editModalKey === 'counsellingConfig' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="counselling-modal-enabled"
                checked={Boolean(modalDraft.showFullContent)}
                onChange={(e) =>
                  setModalDraft((p) => ({ ...p, showFullContent: e.target.checked }))
                }
                className="h-4 w-4 accent-brand-greenDeep rounded"
              />
              <label htmlFor="counselling-modal-enabled" className="text-xs font-semibold text-brand-charcoal">
                Publish Full Counselling Pillars &amp; Consultation Form
              </label>
            </div>
            <FieldEditor
              label="Page Subtitle"
              type="textarea"
              rows={4}
              value={modalDraft.subtitle || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, subtitle: v }))}
            />
          </div>
        )}
      </AdminModal>

      <SaveBar
        onSave={handleSave}
        onReset={handleReset}
        isDirty={isDirty}
        isSaving={isSaving}
        error={saveError}
        lastSavedAt={lastSavedAt}
      />
    </div>
  )
}
