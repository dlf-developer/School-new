import React from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useSiteData } from '../hooks/useSiteData'
import { useSchoolId } from '../hooks/useSchoolId'
import { schoolPath } from '../utils/portalDomain'
import { ArrowLeft, FileText, IndianRupee, ClipboardList, Award } from 'lucide-react'
import AdmissionsEnquiryForm from './school/admissions/AdmissionsEnquiryForm'
import AdmissionsFeeStructure from './school/admissions/AdmissionsFeeStructure'
import AdmissionsProcedure from './school/admissions/AdmissionsProcedure'
import AdmissionsScholarships from './school/admissions/AdmissionsScholarships'
import FaqAccordionSection from './school/shared/FaqAccordionSection'
import { dlpsAdmissionsIntro, dlpsAdmissionsFaqs } from '../data/schools/dlps/admissionsData'
import { dlwsAdmissionsIntro, dlwsAdmissionsFaqs } from '../data/schools/dlws/admissionsData'

export default function SchoolAdmissions() {
  const schoolId = useSchoolId()
  const [searchParams, setSearchParams] = useSearchParams()
  const { schools } = useSiteData()
  const activeBranch = schoolId && schools[schoolId] ? schoolId : 'dlf-sahibabad'
  const currentSchool = schools[activeBranch]
  const isDLWS = activeBranch === 'dlf-greater-noida'
  const admissionsIntro = isDLWS ? dlwsAdmissionsIntro : dlpsAdmissionsIntro
  const admissionsFaqs = isDLWS ? dlwsAdmissionsFaqs : dlpsAdmissionsFaqs

  const theme = currentSchool?.theme || {
    primary: 'brand-greenDeep',
    vibrant: 'brand-greenVibrant',
    accent: 'brand-gold',
    accentHex: '#C59B27',
  }

  const tabs = [
    { id: 'enquiry', label: 'Enquiry Form', Icon: FileText },
    { id: 'fee-structure', label: 'Fee Structure', Icon: IndianRupee },
    { id: 'procedure', label: 'Admissions Process', Icon: ClipboardList },
    { id: 'scholarships', label: 'Scholarships', Icon: Award },
  ]

  const activeTab = searchParams.get('tab') || 'enquiry'
  const setTab = (id) => setSearchParams({ tab: id })

  return (
    <div className="pt-40 sm:pt-44 pb-16 min-h-screen text-brand-charcoal selection:bg-brand-gold/30">
      <div className="w-[96%] max-w-[1600px] mx-auto px-4 md:px-12 space-y-10">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
          <div>
            <span className={`text-xs uppercase tracking-widest font-extrabold text-${theme.vibrant}`}>
              Enrolment
            </span>
            <h1 className={`font-serif text-3xl sm:text-4xl font-bold text-${theme.primary}`}>Admissions</h1>
            <p className="text-xs sm:text-sm text-brand-muted mt-1.5 font-inter font-medium max-w-3xl leading-relaxed">
              {admissionsIntro}
            </p>
          </div>
          <Link
            to={schoolPath(activeBranch)}
            className={`flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-${theme.primary} hover:opacity-80 transition-opacity shrink-0`}
          >
            <ArrowLeft className="w-4 h-4" /> Back to {currentSchool?.shortLocation || 'School'} Home
          </Link>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-2">
          {tabs.map((tab) => {
            const TabIcon = tab.Icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setTab(tab.id)}
                style={{ touchAction: 'manipulation' }}
                className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer shrink-0 border min-h-[44px] ${
                  isActive
                    ? `bg-${theme.primary} text-white border-${theme.primary} shadow-md`
                    : 'bg-white text-brand-charcoal border-gray-200 hover:bg-gray-50 active:bg-gray-100'
                }`}
              >
                <TabIcon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Active Tab Content */}
        {activeTab === 'enquiry' && <AdmissionsEnquiryForm theme={theme} currentSchool={currentSchool} />}
        {activeTab === 'fee-structure' && (
          <AdmissionsFeeStructure
            theme={theme}
            currentSchool={currentSchool}
            onGoToEnquiry={() => setTab('enquiry')}
          />
        )}
        {activeTab === 'procedure' && <AdmissionsProcedure theme={theme} currentSchool={currentSchool} />}
        {activeTab === 'scholarships' && <AdmissionsScholarships theme={theme} currentSchool={currentSchool} />}
      </div>

      {/* Branch-Isolated Admissions FAQ Section + JSON-LD */}
      <FaqAccordionSection
        faqs={admissionsFaqs}
        eyebrow="Admissions FAQs"
        title={`Frequently Asked Questions — ${currentSchool?.name || 'Admissions'}`}
        subtitle={
          isDLWS
            ? 'Common parent queries about admission in Noida and Greater Noida at DLF World School.'
            : 'Common parent queries about admission in Ghaziabad schools at DLF Public School.'
        }
        theme={theme}
        schemaId={`${activeBranch}-admissions-faqs`}
      />
    </div>
  )
}
