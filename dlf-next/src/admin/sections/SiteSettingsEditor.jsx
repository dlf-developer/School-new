'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Settings2, Globe, Mail, Megaphone, AlertCircle } from 'lucide-react'
import { useSiteData } from '../../hooks/useSiteData'
import { useFeedback } from '../context/FeedbackContext'
import CustomSelect from '../components/CustomSelect'
import FieldEditor from '../components/FieldEditor'
import SaveBar from '../components/SaveBar'
import AdminModal from '../components/AdminModal'
import SectionSummaryCard from '../components/SectionSummaryCard'
import { validateUrlMap } from '../../lib/url-validation'

const DEFAULT_MASTER_SETTINGS = {
  email: 'info@dlfoundation.co.in',
  phone: '+91-120-2625202',
  address: 'Sector 2, Rajender Nagar, Sahibabad, Ghaziabad, UP 201005',
  announcementEnabled: false,
  announcementText: '',
  announcementLink: '',
  facebook: '',
  instagram: '',
  youtube: '',
  linkedin: '',
  twitter: '',
}

function getDefaultBranchContact(schoolId) {
  if (schoolId === 'dlf-greater-noida') {
    return {
      email: 'admissions@dlws.edu.in',
      phone: '+91-9871034444',
      whatsapp: '',
      address: 'Sector Zeta-1, Greater Noida, Uttar Pradesh',
      mapUrl: '',
      registrationUrl: 'https://dlws.edunexttechnologies.com/mvc/std/DynamicEnquiryForm',
      facebook: '',
      instagram: '',
      youtube: '',
      linkedin: '',
      twitter: '',
    }
  }
  return {
    email: 'contactus@dlps.co.in',
    phone: '+91-120-2625202',
    whatsapp: '',
    address: 'Sector 2, Rajender Nagar, Sahibabad, Ghaziabad, UP 201005',
    mapUrl: '',
    registrationUrl: 'https://dlps.edunexttechnologies.com/mvc/std/DynamicEnquiryForm',
    facebook: '',
    instagram: '',
    youtube: '',
    linkedin: '',
    twitter: '',
  }
}

export default function SiteSettingsEditor({ currentUser }) {
  const { toast, confirm } = useFeedback()
  const {
    global,
    schools,
    saveGlobal,
    saveSchoolFull,
    setSectionDirty,
    lastSavedMap,
  } = useSiteData()

  const userScope = currentUser?.schoolScope || 'all'
  const isSuper = currentUser?.role === 'superadmin' || userScope === 'all'

  const scopeOptions = [
    ...(isSuper || userScope === 'master'
      ? [{ value: 'master', label: 'Master Group (dlfoundation.co.in)' }]
      : []),
    ...(isSuper || userScope === 'dlf-sahibabad'
      ? [{ value: 'dlf-sahibabad', label: 'DLF Public School (www.dlps.co.in)' }]
      : []),
    ...(isSuper || userScope === 'dlf-greater-noida'
      ? [{ value: 'dlf-greater-noida', label: 'DLF World School (www.dlws.edu.in)' }]
      : []),
  ]

  const [selectedScope, setSelectedScope] = useState(scopeOptions[0]?.value || 'master')
  const [form, setForm] = useState(DEFAULT_MASTER_SETTINGS)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [lastSavedAt, setLastSavedAt] = useState(null)
  const loadedScopeRef = useRef(null)

  // Modal state: 'contact' | 'banner' | 'social' | null
  const [activeModal, setActiveModal] = useState(null)
  const [modalDraft, setModalDraft] = useState({})
  const [modalBaseline, setModalBaseline] = useState('')

  useEffect(() => {
    const scopeChanged = loadedScopeRef.current !== selectedScope
    if (scopeChanged || !isDirty) {
      loadedScopeRef.current = selectedScope
      if (selectedScope === 'master') {
        setForm({ ...DEFAULT_MASTER_SETTINGS, ...(global?.siteSettings || {}) })
        setLastSavedAt(lastSavedMap?.['global:siteSettings'] || null)
      } else {
        const defaults = getDefaultBranchContact(selectedScope)
        setForm({ ...defaults, ...(schools?.[selectedScope]?.contactInfo || {}) })
        setLastSavedAt(lastSavedMap?.[`school:${selectedScope}`] || null)
      }
      if (scopeChanged) {
        setIsDirty(false)
        setSaveError('')
      }
    }
  }, [selectedScope, global, schools, isDirty, lastSavedMap])

  useEffect(() => {
    setSectionDirty('siteSettings', isDirty)
    return () => setSectionDirty('siteSettings', false)
  }, [isDirty, setSectionDirty])

  const openModal = (which) => {
    const snap = { ...form }
    setModalDraft(snap)
    setModalBaseline(JSON.stringify(snap))
    setActiveModal(which)
  }

  const closeModal = () => {
    setActiveModal(null)
    setModalBaseline('')
  }

  const isModalDirty = Boolean(activeModal) && JSON.stringify(modalDraft) !== modalBaseline

  const invalidModalUrls = validateUrlMap(
    activeModal === 'banner'
      ? { 'Announcement Link': modalDraft.announcementLink }
      : activeModal === 'social'
      ? {
          Facebook: modalDraft.facebook,
          Instagram: modalDraft.instagram,
          YouTube: modalDraft.youtube,
          LinkedIn: modalDraft.linkedin,
          Twitter: modalDraft.twitter,
        }
      : selectedScope !== 'master'
      ? { 'Map URL': modalDraft.mapUrl, 'Registration URL': modalDraft.registrationUrl }
      : {}
  )

  const applyModal = () => {
    if (invalidModalUrls.length > 0) {
      toast.error(`Invalid URL protocol in: ${invalidModalUrls.join(', ')}.`)
      return
    }
    setForm(modalDraft)
    setIsDirty(true)
    setSaveError('')
    closeModal()
  }

  const invalidUrls = validateUrlMap(
    selectedScope === 'master'
      ? {
          'Announcement Link': form.announcementLink,
          Facebook: form.facebook,
          Instagram: form.instagram,
          YouTube: form.youtube,
          LinkedIn: form.linkedin,
          Twitter: form.twitter,
        }
      : {
          'Map URL': form.mapUrl,
          'Registration URL': form.registrationUrl,
          Facebook: form.facebook,
          Instagram: form.instagram,
          YouTube: form.youtube,
          LinkedIn: form.linkedin,
          Twitter: form.twitter,
        }
  )

  const handleSave = async () => {
    if (invalidUrls.length > 0) {
      const msg = `Invalid URL protocol in: ${invalidUrls.join(', ')}. Use https://, http://, /, tel:, or mailto:.`
      setSaveError(msg)
      toast.error(msg)
      return
    }
    try {
      setIsSaving(true)
      setSaveError('')
      if (selectedScope === 'master') {
        const res = await saveGlobal('siteSettings', form)
        if (res?.data) setForm({ ...DEFAULT_MASTER_SETTINGS, ...res.data })
        setLastSavedAt(res?.savedAt || new Date())
        setIsDirty(false)
        toast.success('Master site settings saved.')
      } else {
        const schoolDoc = schools[selectedScope]
        if (!schoolDoc) throw new Error('Branch school document not loaded.')
        const nextPayload = { ...schoolDoc, contactInfo: form }
        const res = await saveSchoolFull(selectedScope, nextPayload)
        setForm({ ...getDefaultBranchContact(selectedScope), ...(res?.data?.contactInfo || form) })
        setLastSavedAt(res?.savedAt || new Date())
        setIsDirty(false)
        toast.success(`Saved contact settings for ${schoolDoc.name}.`)
      }
    } catch (err) {
      setSaveError(err.message || 'Failed to save site settings.')
      toast.error(err.message || 'Failed to save site settings.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    const ok = await confirm({
      title: 'Reset Settings?',
      message: 'Restore default contact info and social links for this portal?',
      confirmLabel: 'Reset Defaults',
      tone: 'danger',
    })
    if (!ok) return
    try {
      setIsSaving(true)
      setSaveError('')
      if (selectedScope === 'master') {
        const res = await saveGlobal('siteSettings', DEFAULT_MASTER_SETTINGS)
        setForm(res?.data || DEFAULT_MASTER_SETTINGS)
        setLastSavedAt(res?.savedAt || new Date())
      } else {
        const schoolDoc = schools[selectedScope]
        if (!schoolDoc) throw new Error('Branch school document not loaded.')
        const defaults = getDefaultBranchContact(selectedScope)
        const res = await saveSchoolFull(selectedScope, { ...schoolDoc, contactInfo: defaults })
        setForm(res?.data?.contactInfo || defaults)
        setLastSavedAt(res?.savedAt || new Date())
      }
      setIsDirty(false)
      toast.success('Settings reset to defaults.')
    } catch (err) {
      setSaveError(err.message || 'Failed to reset settings.')
      toast.error(err.message || 'Failed to reset settings.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 pb-28">
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-200 gap-4">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-brand-greenDeep" />
            Site Settings &amp; Contacts
          </h2>
          <p className="text-xs text-brand-muted mt-1">
            Isolated contact channels, social links, registration URLs, and announcement banner settings per domain.
          </p>
        </div>

        <div className="flex items-center gap-3 min-w-[290px]">
          <span className="text-xs text-brand-muted font-semibold uppercase tracking-wider shrink-0">
            Portal:
          </span>
          <CustomSelect
            className="flex-1"
            value={selectedScope}
            disabled={scopeOptions.length <= 1}
            onChange={async (val) => {
              if (val === selectedScope) return
              if (isDirty) {
                const ok = await confirm({
                  title: 'Switch Portal?',
                  message: 'Discard unsaved site settings edits before switching?',
                  confirmLabel: 'Discard & Switch',
                  cancelLabel: 'Keep Editing',
                  tone: 'danger',
                })
                if (!ok) return
              }
              setSelectedScope(val)
            }}
            options={scopeOptions}
          />
        </div>
      </div>

      {/* Contact Summary Card */}
      <SectionSummaryCard
        title="Primary Contact Information"
        subtitle="Official phone, email, address, and branch links."
        icon={Mail}
        actionLabel="Edit Contacts"
        onEdit={() => openModal('contact')}
        fields={[
          { label: 'Email', value: form.email },
          { label: 'Phone', value: form.phone },
          ...(selectedScope !== 'master'
            ? [
                { label: 'WhatsApp', value: form.whatsapp },
                { label: 'Registration URL', value: form.registrationUrl, full: true },
                { label: 'Map Link', value: form.mapUrl, full: true },
              ]
            : []),
          { label: 'Address', value: form.address, full: true },
        ]}
      />

      {/* Master Announcement Banner Card */}
      {selectedScope === 'master' && (
        <SectionSummaryCard
          title="Admissions Announcement Banner"
          subtitle="Site-wide announcement strip shown across Master Group pages."
          icon={Megaphone}
          badge={form.announcementEnabled ? 'Enabled' : 'Disabled'}
          badgeTone={form.announcementEnabled ? 'success' : 'default'}
          actionLabel="Edit Banner"
          onEdit={() => openModal('banner')}
          fields={[
            { label: 'Banner Text', value: form.announcementText },
            { label: 'Link URL', value: form.announcementLink },
          ]}
        />
      )}

      {/* Social Media Channels Card */}
      <SectionSummaryCard
        title="Social Media Links"
        subtitle="Official profiles for this domain."
        icon={Globe}
        actionLabel="Edit Socials"
        onEdit={() => openModal('social')}
        fields={[
          { label: 'Facebook', value: form.facebook },
          { label: 'Instagram', value: form.instagram },
          { label: 'YouTube', value: form.youtube },
          { label: 'LinkedIn', value: form.linkedin },
          { label: 'X / Twitter', value: form.twitter },
        ]}
      />

      {/* Modal: Contact Info */}
      <AdminModal
        isOpen={activeModal === 'contact'}
        onClose={closeModal}
        isDirty={isModalDirty}
        title="Edit Primary Contact Information"
        subtitle="Changes update the draft. Click Save Changes to persist to MongoDB."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyModal}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              Apply Changes
            </button>
          </>
        }
      >
        <div className="space-y-4">
          {invalidModalUrls.length > 0 && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Invalid URL protocol in: {invalidModalUrls.join(', ')}</span>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldEditor
              label="Official Email"
              type="email"
              value={modalDraft.email || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, email: v }))}
            />
            <FieldEditor
              label="Primary Phone"
              value={modalDraft.phone || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, phone: v }))}
            />
            {selectedScope !== 'master' && (
              <>
                <FieldEditor
                  label="WhatsApp Number"
                  value={modalDraft.whatsapp || ''}
                  onChange={(v) => setModalDraft((p) => ({ ...p, whatsapp: v }))}
                  placeholder="+91-..."
                />
                <FieldEditor
                  label="External Registration URL"
                  value={modalDraft.registrationUrl || ''}
                  onChange={(v) => setModalDraft((p) => ({ ...p, registrationUrl: v }))}
                  placeholder="https://..."
                />
              </>
            )}
          </div>
          <FieldEditor
            label="Campus / Foundation Address"
            type="textarea"
            rows={2}
            value={modalDraft.address || ''}
            onChange={(v) => setModalDraft((p) => ({ ...p, address: v }))}
          />
          {selectedScope !== 'master' && (
            <FieldEditor
              label="Google Maps Embed / Directions Link"
              value={modalDraft.mapUrl || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, mapUrl: v }))}
              placeholder="https://maps.google.com/..."
            />
          )}
        </div>
      </AdminModal>

      {/* Modal: Announcement Banner */}
      <AdminModal
        isOpen={activeModal === 'banner'}
        onClose={closeModal}
        isDirty={isModalDirty}
        title="Edit Announcement Banner"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyModal}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              Apply Changes
            </button>
          </>
        }
      >
        <div className="space-y-4">
          {invalidModalUrls.length > 0 && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Invalid URL protocol in: {invalidModalUrls.join(', ')}</span>
            </div>
          )}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="site-banner-modal-enabled"
              checked={Boolean(modalDraft.announcementEnabled)}
              onChange={(e) =>
                setModalDraft((p) => ({ ...p, announcementEnabled: e.target.checked }))
              }
              className="h-4 w-4 accent-brand-greenDeep rounded"
            />
            <label htmlFor="site-banner-modal-enabled" className="text-xs font-semibold text-brand-charcoal">
              Display announcement banner across Master Group pages
            </label>
          </div>
          <FieldEditor
            label="Banner Text"
            value={modalDraft.announcementText || ''}
            onChange={(v) => setModalDraft((p) => ({ ...p, announcementText: v }))}
            placeholder="Admissions Open for Session 2026-27"
          />
          <FieldEditor
            label="Banner Link URL"
            value={modalDraft.announcementLink || ''}
            onChange={(v) => setModalDraft((p) => ({ ...p, announcementLink: v }))}
            placeholder="/school/dlf-sahibabad/admissions"
          />
        </div>
      </AdminModal>

      {/* Modal: Social Links */}
      <AdminModal
        isOpen={activeModal === 'social'}
        onClose={closeModal}
        isDirty={isModalDirty}
        title="Edit Social Media Links"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyModal}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              Apply Changes
            </button>
          </>
        }
      >
        <div className="space-y-4">
          {invalidModalUrls.length > 0 && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Invalid URL protocol in: {invalidModalUrls.join(', ')}</span>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FieldEditor
              label="Facebook URL"
              value={modalDraft.facebook || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, facebook: v }))}
              placeholder="https://facebook.com/..."
            />
            <FieldEditor
              label="Instagram URL"
              value={modalDraft.instagram || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, instagram: v }))}
              placeholder="https://instagram.com/..."
            />
            <FieldEditor
              label="YouTube URL"
              value={modalDraft.youtube || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, youtube: v }))}
              placeholder="https://youtube.com/..."
            />
            <FieldEditor
              label="LinkedIn URL"
              value={modalDraft.linkedin || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, linkedin: v }))}
              placeholder="https://linkedin.com/..."
            />
            <FieldEditor
              label="X / Twitter URL"
              value={modalDraft.twitter || ''}
              onChange={(v) => setModalDraft((p) => ({ ...p, twitter: v }))}
              placeholder="https://x.com/..."
            />
          </div>
        </div>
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
