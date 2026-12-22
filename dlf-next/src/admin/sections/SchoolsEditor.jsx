import React, { useState, useEffect } from 'react'
import { useSiteData } from '../../hooks/useSiteData'
import FieldEditor from '../components/FieldEditor'
import CustomSelect from '../components/CustomSelect'
import CardRepeater from '../components/CardRepeater'
import ImageUrlPicker from '../components/ImageUrlPicker'
import SaveBar from '../components/SaveBar'
import {
  School,
  Settings,
  Image as ImageIcon,
  HelpCircle,
  BookOpen,
  Layers,
  CheckCircle,
  Palette,
  UserCheck,
  FileText,
  Link2,
  HeartHandshake,
} from 'lucide-react'

export default function SchoolsEditor({ currentUser }) {
  const { schools, saveSchoolFull, resetSchool } = useSiteData()
  const userScope = currentUser?.schoolScope || 'all'
  const isScoped =
    currentUser?.role !== 'superadmin' && ['dlf-sahibabad', 'dlf-greater-noida'].includes(userScope)
  const [selectedSchoolId, setSelectedSchoolId] = useState(isScoped ? userScope : 'dlf-sahibabad')
  const [schoolData, setSchoolData] = useState(null)
  const [activeTab, setActiveTab] = useState('general')
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  // Load school data when selected school changes or hook state updates
  useEffect(() => {
    if (schools[selectedSchoolId]) {
      setSchoolData(JSON.parse(JSON.stringify(schools[selectedSchoolId])))
      setIsDirty(false)
    }
  }, [selectedSchoolId, schools])

  if (!schoolData) return <div className="text-gray-400">Loading school database...</div>

  const handleFieldChange = (field, value) => {
    setSchoolData(prev => ({ ...prev, [field]: value }))
    setIsDirty(true)
  }

  const handleNestedFieldChange = (parent, field, value) => {
    setSchoolData(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
      }
    }))
    setIsDirty(true)
  }

  // Specific nested collections updating helpers
  const handleUpdateHeroStats = (updatedStats) => {
    setSchoolData(prev => ({
      ...prev,
      hero: { ...prev.hero, stats: updatedStats }
    }))
    setIsDirty(true)
  }

  const handleUpdateAdmissionsSteps = (updatedSteps) => {
    setSchoolData(prev => ({
      ...prev,
      admissions: { ...prev.admissions, steps: updatedSteps }
    }))
    setIsDirty(true)
  }

  const handleUpdateCurriculumStages = (updatedStages) => {
    setSchoolData(prev => ({
      ...prev,
      curriculum: { ...prev.curriculum, stages: updatedStages }
    }))
    setIsDirty(true)
  }

  const handleUpdateCampusImages = (updatedImages) => {
    setSchoolData(prev => ({
      ...prev,
      campus: { ...prev.campus, images: updatedImages }
    }))
    setIsDirty(true)
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      setSaveError('')
      await saveSchoolFull(selectedSchoolId, schoolData)
      setIsDirty(false)
    } catch (err) {
      setSaveError(err.message || 'Failed to save branch updates.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = () => {
    if (confirm(`Are you sure you want to reset all parameters of ${schoolData.name} to defaults?`)) {
      Object.keys(schoolData).forEach(key => {
        resetSchool(selectedSchoolId, key)
      })
      setIsDirty(false)
    }
  }

  const subTabs = [
    { id: 'general', label: 'General Info', icon: Settings },
    { id: 'theme', label: 'Theme Colors', icon: Palette },
    { id: 'hero', label: 'Hero Banner', icon: ImageIcon },
    { id: 'leadership', label: 'Leadership & Desk', icon: UserCheck },
    { id: 'admissions', label: 'Admissions Steps', icon: HelpCircle },
    { id: 'curriculum', label: 'Curriculum & Campus', icon: BookOpen },
    { id: 'holistic', label: 'Holistic & Sports', icon: Layers },
    { id: 'editorials', label: 'Editorials', icon: FileText },
    { id: 'usefulLinks', label: 'Useful Links', icon: Link2 },
    { id: 'counselling', label: 'Counselling', icon: HeartHandshake },
  ]

  return (
    <div className="space-y-6 pb-28">
      {/* School Picker Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-800 gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <School className="h-5 w-5 text-brand-gold" />
            Branch Schools Editor
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Configure branch-specific landing headers, local admissions criteria, campus photos, and programs.
          </p>
        </div>

        <div className="flex items-center gap-3 min-w-[280px]">
          <span className="text-xs text-gray-500 font-semibold uppercase tracking-wider shrink-0">Branch:</span>
          <CustomSelect
            className="flex-1"
            value={selectedSchoolId}
            disabled={isScoped}
            onChange={(val) => {
              if (isDirty && !confirm('You have unsaved changes. Switching branches will discard them. Continue?')) {
                return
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

      {saveError && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
          {saveError}
        </div>
      )}

      {/* Editor Sub-tab Navigation */}
      <div className="flex border-b border-gray-800 overflow-x-auto gap-2 py-1 scrollbar-none">
        {subTabs.map(tab => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all border whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-brand-gold/10 border-brand-gold/40 text-brand-gold shadow-[0_0_10px_rgba(197,155,39,0.1)]'
                  : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-gray-800/40'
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
        {/* PANEL: General & Theme */}
        {activeTab === 'general' && (
          <div className="bg-[#0c0c14]/80 backdrop-blur-md border border-gray-800 rounded-xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-brand-gold uppercase tracking-wider border-b border-gray-800/60 pb-2">School Metadata</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <FieldEditor
                label="Full School Name"
                value={schoolData.name}
                onChange={(val) => handleFieldChange('name', val)}
                placeholder="e.g. DLF Public School"
              />
              <FieldEditor
                label="Location Tag"
                value={schoolData.shortLocation}
                onChange={(val) => handleFieldChange('shortLocation', val)}
                placeholder="e.g. Sahibabad"
                description="City label used in mega menus"
              />
              <FieldEditor
                label="Accreditation / Tagline"
                value={schoolData.cbseInfo}
                onChange={(val) => handleFieldChange('cbseInfo', val)}
                placeholder="e.g. Flagship Campus"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <FieldEditor
                label="Contact Phone"
                value={schoolData.phone}
                onChange={(val) => handleFieldChange('phone', val)}
                placeholder="e.g. +91-9871034444"
              />
              <FieldEditor
                label="Status in Mega Menu"
                type="select"
                options={[
                  { label: 'Active (Show in Nav Menu)', value: 'true' },
                  { label: 'Inactive (Hide from Nav Menu)', value: 'false' }
                ]}
                value={schoolData.active?.toString()}
                onChange={(val) => handleFieldChange('active', val === 'true')}
                description="Toggle visibility in header navigation dropdowns"
              />
              <ImageUrlPicker
                label="Nav Header Hover Cover Image"
                value={schoolData.coverImage}
                onChange={(val) => handleFieldChange('coverImage', val)}
                description="Optional cover photo in header hover tab"
              />
            </div>
          </div>
        )}

        {/* PANEL: Hero Banner */}
        {activeTab === 'hero' && (
          <div className="bg-[#0c0c14]/80 backdrop-blur-md border border-gray-800 rounded-xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-brand-gold uppercase tracking-wider border-b border-gray-800/60 pb-2">Hero Section Customization</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ImageUrlPicker
                label="Hero Background Image"
                value={schoolData.hero?.image}
                onChange={(val) => handleNestedFieldChange('hero', 'image', val)}
                description="Banner image shown at top of school homepage"
              />
              <div className="space-y-4">
                <FieldEditor
                  label="Accolade Legacy Badge Text"
                  value={schoolData.hero?.legacy}
                  onChange={(val) => handleNestedFieldChange('hero', 'legacy', val)}
                  placeholder="e.g. 28+ Years of Educational Legacy"
                />
                <FieldEditor
                  label="Hero Text Subtitle"
                  type="textarea"
                  value={schoolData.hero?.subtitle}
                  onChange={(val) => handleNestedFieldChange('hero', 'subtitle', val)}
                  placeholder="Hero main introductory paragraph details..."
                  rows={4}
                />
              </div>
            </div>

            {/* Title Words Breakdown */}
            <div className="border-t border-gray-800/80 pt-6">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Title Heading Components (Three lines layout)</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-black/30 p-4 rounded-lg border border-gray-800/60 space-y-4">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Line 1 Words</span>
                  <FieldEditor
                    label="Prefix Word"
                    value={schoolData.hero?.titleLine1}
                    onChange={(val) => handleNestedFieldChange('hero', 'titleLine1', val)}
                    placeholder="e.g. Sculpting"
                  />
                  <FieldEditor
                    label="Italic Word Accent"
                    value={schoolData.hero?.italicWord1}
                    onChange={(val) => handleNestedFieldChange('hero', 'italicWord1', val)}
                    placeholder="e.g. Minds"
                  />
                </div>

                <div className="bg-black/30 p-4 rounded-lg border border-gray-800/60 space-y-4">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Line 2 Words</span>
                  <FieldEditor
                    label="Prefix Word"
                    value={schoolData.hero?.titleLine2}
                    onChange={(val) => handleNestedFieldChange('hero', 'titleLine2', val)}
                    placeholder="e.g. Empowering"
                  />
                  <FieldEditor
                    label="Underlined Word Accent"
                    value={schoolData.hero?.underlineWord}
                    onChange={(val) => handleNestedFieldChange('hero', 'underlineWord', val)}
                    placeholder="e.g. Souls"
                  />
                </div>

                <div className="bg-black/30 p-4 rounded-lg border border-gray-800/60 space-y-4">
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Line 3 Words</span>
                  <FieldEditor
                    label="Prefix Word"
                    value={schoolData.hero?.titleLine3}
                    onChange={(val) => handleNestedFieldChange('hero', 'titleLine3', val)}
                    placeholder="e.g. Creating"
                  />
                  <FieldEditor
                    label="Colored Vibrant Word Accent"
                    value={schoolData.hero?.vibrantWord}
                    onChange={(val) => handleNestedFieldChange('hero', 'vibrantWord', val)}
                    placeholder="e.g. Pioneers"
                  />
                </div>
              </div>
            </div>

            {/* School Hero Accolade Strip */}
            <div className="border-t border-gray-800/80 pt-6">
              <CardRepeater
                items={schoolData.hero?.stats || []}
                onUpdate={handleUpdateHeroStats}
                title="Hero Accolade Indicators (Strip)"
                itemName="Stat Item"
                newItemTemplate={{ value: '100%', label: 'Metric Indicator' }}
                renderItemForm={(item, index, updateField) => (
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

        {/* PANEL: Admissions */}
        {activeTab === 'admissions' && (
          <div className="bg-[#0c0c14]/80 backdrop-blur-md border border-gray-800 rounded-xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-brand-gold uppercase tracking-wider border-b border-gray-800/60 pb-2">Admissions Information</h3>
            
            <FieldEditor
              label="Admissions Brief Guide Statement"
              type="textarea"
              value={schoolData.admissions?.guide}
              onChange={(val) => handleNestedFieldChange('admissions', 'guide', val)}
              placeholder="Write local school admissions description statement..."
              rows={3}
            />

            <div className="border-t border-gray-800/80 pt-6">
              <CardRepeater
                items={schoolData.admissions?.steps || []}
                onUpdate={handleUpdateAdmissionsSteps}
                title="Admissions Step Guidelines"
                itemName="Admission Step"
                newItemTemplate={{ title: 'Online Enrollment Step', desc: 'Process details instruction...' }}
                renderItemForm={(item, index, updateField) => (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FieldEditor
                      label="Step Title"
                      value={item.title}
                      onChange={(val) => updateField('title', val)}
                      placeholder="e.g. Document Upload"
                      className="md:col-span-1"
                    />
                    <FieldEditor
                      label="Detailed Guidelines Instruction"
                      type="textarea"
                      value={item.desc}
                      onChange={(val) => updateField('desc', val)}
                      placeholder="Write instruction details for the parents..."
                      rows={2.5}
                      className="md:col-span-2"
                    />
                  </div>
                )}
              />
            </div>
          </div>
        )}

        {/* PANEL: Curriculum & Campus */}
        {activeTab === 'curriculum' && (
          <div className="space-y-6">
            {/* Curriculum Info */}
            <div className="bg-[#0c0c14]/80 backdrop-blur-md border border-gray-800 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-brand-gold uppercase tracking-wider border-b border-gray-800/60 pb-2">Curriculum Highlights</h3>
              <FieldEditor
                label="Curriculum Brief Highlights Statement"
                type="textarea"
                value={schoolData.curriculum?.info}
                onChange={(val) => handleNestedFieldChange('curriculum', 'info', val)}
                placeholder="Write curriculum description overview..."
                rows={3}
              />

              <div className="border-t border-gray-800/80 pt-6">
                <CardRepeater
                  items={schoolData.curriculum?.stages || []}
                  onUpdate={handleUpdateCurriculumStages}
                  title="Academic Stages/Classes"
                  itemName="Academic Stage"
                  newItemTemplate={{ title: 'Stage (e.g. Primary Years)', desc: 'Stage curriculum detail description...' }}
                  renderItemForm={(item, index, updateField) => (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FieldEditor
                        label="Academic Stage Label"
                        value={item.title}
                        onChange={(val) => updateField('title', val)}
                        placeholder="e.g. Middle Years (VI-VIII)"
                        className="md:col-span-1"
                      />
                      <FieldEditor
                        label="Pedagogy & Subjects Description"
                        type="textarea"
                        value={item.desc}
                        onChange={(val) => updateField('desc', val)}
                        placeholder="Describe focus, pedagogy, and projects..."
                        rows={2.5}
                        className="md:col-span-2"
                      />
                    </div>
                  )}
                />
              </div>
            </div>

            {/* Campus details */}
            <div className="bg-[#0c0c14]/80 backdrop-blur-md border border-gray-800 rounded-xl p-6 space-y-6">
              <h3 className="text-sm font-bold text-brand-gold uppercase tracking-wider border-b border-gray-800/60 pb-2">Campus Description & Tour Images</h3>
              
              <FieldEditor
                label="Campus Tour Summary Statement"
                type="textarea"
                value={schoolData.campus?.description}
                onChange={(val) => handleNestedFieldChange('campus', 'description', val)}
                placeholder="Write description summary of campus infrastructure..."
                rows={3}
              />

              <div className="border-t border-gray-800/85 pt-6">
                <CardRepeater
                  items={schoolData.campus?.images?.map((img, idx) => ({ id: `img-${idx}-${Date.now()}`, url: img })) || []}
                  onUpdate={(updatedList) => handleUpdateCampusImages(updatedList.map(item => item.url))}
                  title="Campus Infrastructure Gallery"
                  itemName="Campus Photo"
                  newItemTemplate={{ url: '/images/campus-infrastructure.jpg' }}
                  renderItemForm={(item, index, updateField) => (
                    <ImageUrlPicker
                      label="Infrastructure Photo URL"
                      value={item.url}
                      onChange={(val) => updateField('url', val)}
                      description="Enter public file path or external web image link"
                    />
                  )}
                />
              </div>
            </div>
          </div>
        )}

        {/* PANEL: Holistic */}
        {activeTab === 'holistic' && (
          <div className="bg-[#0c0c14]/80 backdrop-blur-md border border-gray-800 rounded-xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-brand-gold uppercase tracking-wider border-b border-gray-800/60 pb-2">Holistic Development & Sports Wing</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FieldEditor
                label="Performing Arts Arena Description"
                type="textarea"
                value={schoolData.holistic?.performingArts}
                onChange={(val) => handleNestedFieldChange('holistic', 'performingArts', val)}
                placeholder="Describe facilities, dance, music, and theatres..."
                rows={6}
              />
              <FieldEditor
                label="Sports & Athletics Infrastructure Description"
                type="textarea"
                value={schoolData.holistic?.sports}
                onChange={(val) => handleNestedFieldChange('holistic', 'sports', val)}
                placeholder="Describe athletic arrays, football grids, skating, etc..."
                rows={6}
              />
            </div>
          </div>
        )}

        {/* PANEL: Leadership & Principal Desk */}
        {activeTab === 'leadership' && (
          <div className="space-y-6">
            <div className="bg-[#0c0c14]/80 backdrop-blur-md border border-gray-800 rounded-xl p-6 space-y-6">
              <h3 className="text-sm font-bold text-brand-gold uppercase tracking-wider border-b border-gray-800/60 pb-2">
                Principal / School Head Profile &amp; Desk
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ImageUrlPicker
                  label="Leader Portrait Image"
                  value={schoolData.principalDesk?.image || ''}
                  onChange={(val) => handleNestedFieldChange('principalDesk', 'image', val)}
                  scope={selectedSchoolId}
                />
                <ImageUrlPicker
                  label="Faculty Assembly Showcase Image"
                  value={schoolData.leadership?.assemblyImage || ''}
                  onChange={(val) => handleNestedFieldChange('leadership', 'assemblyImage', val)}
                  scope={selectedSchoolId}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldEditor
                  label="Leader Full Name"
                  value={schoolData.principalDesk?.leaderName || ''}
                  onChange={(val) => handleNestedFieldChange('principalDesk', 'leaderName', val)}
                  placeholder={selectedSchoolId === 'dlf-greater-noida' ? 'Ruchi Jain' : 'Dr. Seema Jerath'}
                />
                <FieldEditor
                  label="Designation"
                  value={schoolData.principalDesk?.designation || ''}
                  onChange={(val) => handleNestedFieldChange('principalDesk', 'designation', val)}
                  placeholder={selectedSchoolId === 'dlf-greater-noida' ? 'School Head' : 'Principal'}
                />
                <FieldEditor
                  label="Desk Section Title"
                  value={schoolData.principalDesk?.title || ''}
                  onChange={(val) => handleNestedFieldChange('principalDesk', 'title', val)}
                />
              </div>
              <FieldEditor
                label="Featured Quote"
                type="textarea"
                rows={3}
                value={schoolData.principalDesk?.quote || ''}
                onChange={(val) => handleNestedFieldChange('principalDesk', 'quote', val)}
              />
              <FieldEditor
                label="Leadership Vision Summary"
                type="textarea"
                rows={4}
                value={schoolData.leadership?.vision || ''}
                onChange={(val) => handleNestedFieldChange('leadership', 'vision', val)}
              />
            </div>
          </div>
        )}

        {/* PANEL: Editorials */}
        {activeTab === 'editorials' && (
          <div className="bg-[#0c0c14]/80 backdrop-blur-md border border-gray-800 rounded-xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-brand-gold uppercase tracking-wider border-b border-gray-800/60 pb-2">
              Branch Editorials
            </h3>
            <CardRepeater
              items={schoolData.editorials || []}
              onUpdate={(updated) => handleFieldChange('editorials', updated)}
              title="Editorial Articles"
              itemName="Editorial"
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

        {/* PANEL: Useful Links */}
        {activeTab === 'usefulLinks' && (
          <div className="bg-[#0c0c14]/80 backdrop-blur-md border border-gray-800 rounded-xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-brand-gold uppercase tracking-wider border-b border-gray-800/60 pb-2">
              Branch Portal &amp; Resource Links
            </h3>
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

        {/* PANEL: Counselling */}
        {activeTab === 'counselling' && (
          <div className="bg-[#0c0c14]/80 backdrop-blur-md border border-gray-800 rounded-xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-brand-gold uppercase tracking-wider border-b border-gray-800/60 pb-2">
              Counselling &amp; Wellness Page Configuration
            </h3>
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="counselling-enabled"
                checked={Boolean(schoolData.counselling?.showFullContent)}
                onChange={(e) =>
                  handleNestedFieldChange('counselling', 'showFullContent', e.target.checked)
                }
                className="h-4 w-4 accent-brand-gold rounded"
              />
              <label htmlFor="counselling-enabled" className="text-xs font-semibold text-gray-300">
                Publish Full Counselling Pillars &amp; Consultation Form (uncheck to show Under Progress notice)
              </label>
            </div>
            <FieldEditor
              label="Page Subtitle"
              type="textarea"
              rows={3}
              value={schoolData.counselling?.subtitle || ''}
              onChange={(val) => handleNestedFieldChange('counselling', 'subtitle', val)}
            />
          </div>
        )}

        {/* PANEL: Theme Colors */}
        {activeTab === 'theme' && (
          <div className="bg-[#0c0c14]/80 backdrop-blur-md border border-gray-800 rounded-xl p-6 space-y-6">
            <h3 className="text-sm font-bold text-brand-gold uppercase tracking-wider border-b border-gray-800/60 pb-2">Theme Customization</h3>
            <p className="text-xs text-gray-400">
              Customize the look and feel of the branch landing page. You can specify tailwind color classes or specific hex values for dynamic overlays.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FieldEditor
                label="Primary Color Class"
                value={schoolData.theme?.primary}
                onChange={(val) => handleNestedFieldChange('theme', 'primary', val)}
                placeholder="e.g. brand-greenDeep or brand-purpleDeep"
                description="Tailwind color class for headers, base backgrounds, and main headings."
              />
              <FieldEditor
                label="Vibrant Highlight Color Class"
                value={schoolData.theme?.vibrant}
                onChange={(val) => handleNestedFieldChange('theme', 'vibrant', val)}
                placeholder="e.g. brand-purpleVibrant or brand-greenVibrant"
                description="Tailwind color class for active menu items, indicators, and minor callouts."
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <FieldEditor
                label="Accent Highlight Class"
                value={schoolData.theme?.accent}
                onChange={(val) => handleNestedFieldChange('theme', 'accent', val)}
                placeholder="e.g. brand-purpleVibrant or brand-gold"
                description="Tailwind color class for primary CTAs and underlined/italic text accents."
              />
              <FieldEditor
                label="Accent Hex Code"
                value={schoolData.theme?.accentHex}
                onChange={(val) => handleNestedFieldChange('theme', 'accentHex', val)}
                placeholder="e.g. #5E2C84 or #C59B27"
                description="Hex color code used directly for canvas gradients and inline SVG paths."
              />
              <FieldEditor
                label="Card Background Color Hex"
                value={schoolData.theme?.cardBg}
                onChange={(val) => handleNestedFieldChange('theme', 'cardBg', val)}
                placeholder="e.g. #1b3518 or #211c38"
                description="Background hex color code used for card containers on this campus branch."
              />
            </div>
          </div>
        )}
      </div>

      {/* Save Bar trigger */}
      <SaveBar
        onSave={handleSave}
        onReset={handleReset}
        isDirty={isDirty}
        isSaving={isSaving}
      />
    </div>
  )
}
