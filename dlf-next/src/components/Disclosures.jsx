import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useSiteData } from '../hooks/useSiteData'
import { FileText, Download, ExternalLink } from 'lucide-react'

const DEFAULT_DOCUMENTS = [
  { title: 'School Certificate', code: 'DOC-REG-2026', pdfUrl: '' },
  { title: 'Trust / Registration Certificate', code: 'TRUST-REG-98', pdfUrl: '' },
  { title: 'No Objection Certificate (NOC)', code: 'NOC-UP-GOVT', pdfUrl: '' },
  { title: 'Recognition Certificate', code: 'RECOG-CERT-112', pdfUrl: '' },
  { title: 'Building Safety Certificate', code: 'BLDG-SAFE-2025', pdfUrl: '' },
  { title: 'Fire Safety Certificate', code: 'FIRE-SAFE-2026', pdfUrl: '' },
  { title: 'Water & Sanitation Certificate', code: 'WATER-SAN-25', pdfUrl: '' },
]

export default function Disclosures() {
  const { schoolId } = useParams()
  const { schools } = useSiteData()
  const activeBranch = schoolId && schools[schoolId] ? schoolId : 'dlf-sahibabad'
  const currentSchool = schools[activeBranch] || {}
  const theme = currentSchool.theme || {
    primary: 'brand-greenDeep',
    vibrant: 'brand-greenVibrant',
    accent: 'brand-gold',
  }

  const [documents, setDocuments] = useState(DEFAULT_DOCUMENTS)

  useEffect(() => {
    let active = true
    fetch(`/api/disclosures?schoolId=${activeBranch}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && Array.isArray(json?.documents) && json.documents.length > 0) {
          setDocuments(json.documents)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [activeBranch])

  return (
    <div className="pt-40 sm:pt-44 pb-16 min-h-screen text-brand-charcoal selection:bg-brand-gold/30">
      <div className="max-w-7xl mx-auto px-4 md:px-12 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <span className={`text-xs uppercase tracking-widest font-extrabold text-${theme.vibrant}`}>Compliance & Transparency</span>
          <h2 className={`font-serif text-4xl sm:text-5xl font-bold text-${theme.primary}`}>Mandated Public Disclosures</h2>
          <div className={`w-12 h-[2px] bg-${theme.accent} mx-auto`}></div>
          <p className="text-sm text-brand-muted leading-relaxed font-inter">
            Required statutory information and certificates corresponding to {currentSchool.name}.
          </p>
        </div>

        <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-brand-greenDeep/5 shadow-xl overflow-hidden mt-8">
          <div className={`p-6 sm:p-8 bg-gradient-to-br from-${theme.primary} to-${theme.vibrant} text-white`}>
            <h3 className="font-serif text-xl font-bold">Mandatory Public Disclosure Documents</h3>
            <p className="text-xs text-white/80 mt-1">Select and download statutory compliance certificates in PDF format.</p>
          </div>
          <div className="divide-y divide-brand-greenDeep/5">
            {documents.map((doc) => (
              <div key={doc.code} className="flex items-center justify-between p-4 sm:p-6 hover:bg-brand-bg/40 transition-colors">
                <div className="flex items-center gap-3">
                  <FileText className={`w-5 h-5 text-${theme.primary}`} />
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-brand-charcoal">{doc.title}</h4>
                    <p className="text-[10px] text-brand-muted uppercase tracking-wider mt-0.5">{doc.code}</p>
                  </div>
                </div>
                {doc.pdfUrl ? (
                  <a
                    href={doc.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`p-2.5 rounded-xl border border-${theme.primary}/10 text-${theme.primary} hover:bg-${theme.primary} hover:text-white transition-all duration-300 inline-flex items-center gap-1.5 text-xs font-bold`}
                    title="Open PDF"
                  >
                    <Download className="w-4 h-4" />
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-muted px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200">
                    Pending Upload
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
