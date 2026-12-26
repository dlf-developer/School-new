'use client'

import React, { useState } from 'react'
import { Upload, FileText, ExternalLink, AlertCircle, Loader2, Award } from 'lucide-react'
import FieldEditor from '../../components/FieldEditor'
import CardRepeater from '../../components/CardRepeater'
import AdminModal from '../../components/AdminModal'
import SectionSummaryCard from '../../components/SectionSummaryCard'
import { useFeedback } from '../../context/FeedbackContext'
import { isSafeUrl } from '../../../lib/url-validation'
import {
  dlpsAdmissionDocuments,
  defaultDLPSFeeNotes,
  dlpsSponsoredScholarships,
  dlpsConcessionsList,
} from '../../../data/schools/dlps/admissionsData'
import {
  dlwsAdmissionDocuments,
  defaultDLWSFeeNotes,
} from '../../../data/schools/dlws/admissionsData'

function formatBytesToLabel(bytes) {
  if (!bytes || typeof bytes !== 'number') return ''
  if (bytes < 1024) return `${bytes} B`
  const kb = Math.round(bytes / 1024)
  if (kb < 1024) return `${kb} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function hydrateList(arr, prefix, mapItem) {
  if (!Array.isArray(arr)) return []
  return arr.map((item, idx) => ({
    id: item?.id || `${prefix}-${idx}`,
    ...mapItem(item),
  }))
}

export default function AdmissionsDetailsPanel({
  schoolId,
  schoolData,
  onChangeAdmissionsDetails,
  onChangeFeeStructure,
}) {
  const { toast } = useFeedback()
  const isDLWS = schoolId === 'dlf-greater-noida'
  const [uploadingIdx, setUploadingIdx] = useState(null)
  const [isPortalModalOpen, setIsPortalModalOpen] = useState(false)
  const [portalDraft, setPortalDraft] = useState({
    registrationUrl: '',
    registrationFee: '',
    admissionFee: '',
    securityDeposit: '',
  })

  const details = schoolData.admissionsDetails || {}
  const feeStructure = schoolData.feeStructure || {}

  const defaultDocs = isDLWS ? dlwsAdmissionDocuments : dlpsAdmissionDocuments
  const defaultNotes = isDLWS ? defaultDLWSFeeNotes : defaultDLPSFeeNotes

  const documents = hydrateList(
    Array.isArray(details.documents) && details.documents.length > 0
      ? details.documents
      : defaultDocs,
    'adm-doc',
    (d) => ({
      title: d?.title || '',
      desc: d?.desc || '',
      type: d?.type || 'Official PDF',
      size: d?.size || '',
      file: d?.file || '',
      downloadName: d?.downloadName || '',
    })
  )

  const feeNotesItems = hydrateList(
    Array.isArray(details.feeNotes) && details.feeNotes.length > 0
      ? details.feeNotes
      : defaultNotes,
    'fee-note',
    (n) => (typeof n === 'string' ? { text: n } : { text: n?.text || '' })
  )

  const scholarships = hydrateList(
    Array.isArray(details.scholarships) && details.scholarships.length > 0
      ? details.scholarships
      : dlpsSponsoredScholarships,
    'sch',
    (s) => ({ name: s?.name || '', class: s?.class || '' })
  )

  const concessions = hydrateList(
    Array.isArray(details.concessions) && details.concessions.length > 0
      ? details.concessions
      : dlpsConcessionsList,
    'conc',
    (c) => ({
      title: c?.title || '',
      badge: c?.badge || '',
      eligibility: c?.eligibility || '',
    })
  )

  const defaultRegUrl = isDLWS
    ? 'https://dlws.edunexttechnologies.com/mvc/std/DynamicEnquiryForm'
    : 'https://dlps.edunexttechnologies.com/mvc/std/DynamicEnquiryForm'
  const regUrlValue = details.registrationUrl ?? defaultRegUrl
  const regUrlInvalid = regUrlValue.trim() !== '' && !isSafeUrl(regUrlValue, { allowRelative: false })

  const patchDetails = (patch) => {
    onChangeAdmissionsDetails({ ...details, ...patch })
  }

  const handleUploadPdf = async (docIdx, file, updateField) => {
    if (!file) return
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    try {
      setUploadingIdx(docIdx)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('scope', schoolId)
      formData.append('altText', file.name.replace(/\.pdf$/i, ''))
      formData.append('slotKey', `${schoolId}-admission-doc`)

      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.error || 'PDF upload failed.')
      }

      const nextDocs = documents.map((d, i) =>
        i === docIdx
          ? {
              ...d,
              file: json.url,
              size: formatBytesToLabel(file.size) || d.size,
              downloadName: d.downloadName || file.name,
              type: d.type || 'Official PDF',
            }
          : d
      )
      patchDetails({ documents: nextDocs })
      if (updateField) updateField('file', json.url)
      toast.success('PDF uploaded to Media Library and linked.')
    } catch (err) {
      toast.error(err.message || 'PDF upload failed.')
    } finally {
      setUploadingIdx(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Registration Form URL & One-Time Fee Charges Summary Card */}
      <SectionSummaryCard
        title="Registration Portal & One-Time Charges"
        subtitle="External Edunext enquiry URL and non-refundable / refundable one-time fee amounts."
        icon={ExternalLink}
        actionLabel="Edit Portal & Fees"
        onEdit={() => {
          setPortalDraft({
            registrationUrl: regUrlValue,
            registrationFee: feeStructure.registrationFee || '',
            admissionFee: feeStructure.admissionFee || '',
            securityDeposit: feeStructure.securityDeposit || '',
          })
          setIsPortalModalOpen(true)
        }}
        fields={[
          { label: 'Registration URL', value: regUrlValue, full: true },
          { label: 'Registration Fee', value: feeStructure.registrationFee || (isDLWS ? '500' : '1,500') },
          { label: 'Admission Fee', value: feeStructure.admissionFee || '51,000' },
          { label: 'Security Deposit', value: feeStructure.securityDeposit || '10,000' },
        ]}
      />

      <AdminModal
        isOpen={isPortalModalOpen}
        onClose={() => setIsPortalModalOpen(false)}
        isDirty={
          portalDraft.registrationUrl !== regUrlValue ||
          portalDraft.registrationFee !== (feeStructure.registrationFee || '') ||
          portalDraft.admissionFee !== (feeStructure.admissionFee || '') ||
          portalDraft.securityDeposit !== (feeStructure.securityDeposit || '')
        }
        title="Edit Registration Portal & One-Time Charges"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsPortalModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-brand-bg text-xs font-semibold text-brand-charcoal cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (
                  portalDraft.registrationUrl.trim() &&
                  !isSafeUrl(portalDraft.registrationUrl, { allowRelative: false })
                ) {
                  toast.error('Registration URL must start with http:// or https://.')
                  return
                }
                patchDetails({ registrationUrl: portalDraft.registrationUrl })
                onChangeFeeStructure({
                  ...feeStructure,
                  registrationFee: portalDraft.registrationFee,
                  admissionFee: portalDraft.admissionFee,
                  securityDeposit: portalDraft.securityDeposit,
                })
                setIsPortalModalOpen(false)
              }}
              className="px-5 py-2 rounded-xl bg-brand-greenDeep hover:bg-[#22421e] text-white text-xs font-semibold cursor-pointer"
            >
              Apply Changes
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <FieldEditor
            label="Registration / Enquiry Form External URL"
            value={portalDraft.registrationUrl}
            onChange={(val) => setPortalDraft((p) => ({ ...p, registrationUrl: val }))}
            placeholder={defaultRegUrl}
            description="Must start with https:// or http://."
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-gray-100">
            <FieldEditor
              label="Registration Fee (One-Time)"
              value={portalDraft.registrationFee}
              onChange={(val) => setPortalDraft((p) => ({ ...p, registrationFee: val }))}
              placeholder={isDLWS ? '500' : '1,500'}
            />
            <FieldEditor
              label="Admission Fee (One-Time)"
              value={portalDraft.admissionFee}
              onChange={(val) => setPortalDraft((p) => ({ ...p, admissionFee: val }))}
              placeholder="51,000"
            />
            <FieldEditor
              label="Security Deposit (Refundable)"
              value={portalDraft.securityDeposit}
              onChange={(val) => setPortalDraft((p) => ({ ...p, securityDeposit: val }))}
              placeholder="10,000"
            />
          </div>
        </div>
      </AdminModal>

      {/* Official Admission PDFs */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider border-b border-gray-200 pb-2">
          <FileText className="h-4 w-4" />
          Official Admission PDFs &amp; Guidelines
        </div>

        <CardRepeater
          items={documents}
          onUpdate={(updated) => patchDetails({ documents: updated })}
          title="Downloadable Documents"
          itemName="Document"
          getItemSummary={(d) => `${d.title || 'Untitled'} (${d.size || 'PDF'})`}
          newItemTemplate={{
            title: '',
            desc: '',
            type: 'Official PDF',
            size: '',
            file: '',
            downloadName: '',
          }}
          renderItemForm={(doc, idx, updateField) => (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FieldEditor
                  label="Document Title"
                  value={doc.title || ''}
                  onChange={(v) => updateField('title', v)}
                  placeholder="Admission Procedure and Guidelines"
                  className="md:col-span-2"
                />
                <FieldEditor
                  label="File Size Label"
                  value={doc.size || ''}
                  onChange={(v) => updateField('size', v)}
                  placeholder="e.g. 104 KB"
                />
              </div>

              <FieldEditor
                label="Short Description"
                type="textarea"
                rows={2}
                value={doc.desc || ''}
                onChange={(v) => updateField('desc', v)}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FieldEditor
                  label="PDF File URL"
                  value={doc.file || ''}
                  onChange={(v) => updateField('file', v)}
                  placeholder="/media/documents/..."
                />
                <FieldEditor
                  label="Download Filename"
                  value={doc.downloadName || ''}
                  onChange={(v) => updateField('downloadName', v)}
                  placeholder="Admission_Guidelines.pdf"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-brand-greenDeep/8 hover:bg-brand-greenDeep hover:text-white border border-brand-greenDeep/20 text-brand-greenDeep text-xs font-semibold transition-colors cursor-pointer">
                  {uploadingIdx === idx ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Uploading PDF...
                    </>
                  ) : (
                    <>
                      <Upload className="h-3.5 w-3.5" />
                      Upload PDF to Media Library
                    </>
                  )}
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    disabled={uploadingIdx !== null}
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      handleUploadPdf(idx, file, updateField)
                    }}
                  />
                </label>

                {doc.file && isSafeUrl(doc.file) && (
                  <a
                    href={doc.file}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted hover:text-brand-greenDeep"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Preview PDF
                  </a>
                )}
              </div>
            </div>
          )}
        />
      </div>

      {/* Fee Notes */}
      <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
        <h3 className="text-sm font-bold text-brand-greenDeep uppercase tracking-wider border-b border-gray-200 pb-2">
          Fee Structure Notes (Ordered Bullets)
        </h3>
        <CardRepeater
          items={feeNotesItems}
          onUpdate={(updated) =>
            patchDetails({ feeNotes: updated.map((item) => String(item.text || '')) })
          }
          title="Fee Notes"
          itemName="Note"
          getItemSummary={(item) => item.text || 'Empty note'}
          newItemTemplate={{ text: '' }}
          renderItemForm={(item, _idx, updateField) => (
            <FieldEditor
              label="Note Text"
              type="textarea"
              rows={2}
              value={item.text || ''}
              onChange={(v) => updateField('text', v)}
              placeholder="Enter additional fee or program charge note..."
            />
          )}
        />
      </div>

      {/* DLPS-Only Scholarships & Concessions (Strict 3-Way Isolation) */}
      {!isDLWS && (
        <>
          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-bold text-brand-greenDeep uppercase tracking-wider border-b border-gray-200 pb-2">
              <Award className="h-4 w-4 text-brand-gold" />
              Sponsored Scholarships &amp; Named Awards (DLPS Only)
            </div>
            <CardRepeater
              items={scholarships}
              onUpdate={(updated) => patchDetails({ scholarships: updated })}
              title="Sponsored Scholarships"
              itemName="Scholarship"
              getItemSummary={(s) => `${s.name || 'Unnamed'} (${s.class || 'All'})`}
              newItemTemplate={{ name: '', class: '' }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FieldEditor
                    label="Scholarship / Award Name"
                    value={item.name || ''}
                    onChange={(v) => updateField('name', v)}
                    className="md:col-span-2"
                  />
                  <FieldEditor
                    label="Eligible Class / Category"
                    value={item.class || ''}
                    onChange={(v) => updateField('class', v)}
                    placeholder="e.g. Class XII"
                  />
                </div>
              )}
            />
          </div>

          <div className="bg-white border border-brand-greenDeep/12 shadow-sm rounded-xl p-6 space-y-5">
            <h3 className="text-sm font-bold text-brand-greenDeep uppercase tracking-wider border-b border-gray-200 pb-2">
              Concessions Framework (DLPS Only)
            </h3>
            <CardRepeater
              items={concessions}
              onUpdate={(updated) => patchDetails({ concessions: updated })}
              title="Concessions"
              itemName="Concession"
              getItemSummary={(c) => `${c.title || 'Untitled'} (${c.badge || ''})`}
              newItemTemplate={{ title: '', badge: '', eligibility: '' }}
              renderItemForm={(item, _idx, updateField) => (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FieldEditor
                      label="Concession Title"
                      value={item.title || ''}
                      onChange={(v) => updateField('title', v)}
                    />
                    <FieldEditor
                      label="Badge Label"
                      value={item.badge || ''}
                      onChange={(v) => updateField('badge', v)}
                      placeholder="e.g. Alumni Privilege"
                    />
                  </div>
                  <FieldEditor
                    label="Eligibility Criteria"
                    type="textarea"
                    rows={2}
                    value={item.eligibility || ''}
                    onChange={(v) => updateField('eligibility', v)}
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
