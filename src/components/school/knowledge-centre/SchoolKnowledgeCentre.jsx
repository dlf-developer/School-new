import React from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  ClipboardList,
  Compass,
  Cpu,
  FileDown,
  GraduationCap,
  Heart,
  HelpCircle,
  Lightbulb,
  MessageSquareHeart,
  Microscope,
  Scale,
  Trophy,
  Users,
} from 'lucide-react'
import { useSiteData } from '../../../hooks/useSiteData'
import { useSchoolId } from '../../../hooks/useSchoolId'
import { schoolPath } from '../../../utils/portalDomain'
import { getKnowledgeCentrePages, getKnowledgeCentrePage } from '../../../data/schools/knowledgeCentreRegistry'
import FaqAccordionSection from '../shared/FaqAccordionSection'

const ICON_MAP = {
  Users,
  Lightbulb,
  Heart,
  Compass,
  GraduationCap,
  Microscope,
  BarChart3,
  BookOpen,
  Scale,
  Trophy,
  Award,
  BookMarked,
  MessageSquareHeart,
  FileDown,
  HelpCircle,
  Cpu,
  ClipboardList,
}

export default function SchoolKnowledgeCentre() {
  const { topicSlug } = useParams()
  const schoolId = useSchoolId()
  const { schools } = useSiteData()

  const activeBranch = schoolId && schools[schoolId] ? schoolId : 'dlf-sahibabad'
  const currentSchool = schools[activeBranch]
  const isDLWS = activeBranch === 'dlf-greater-noida'

  const theme = currentSchool?.theme || {
    primary: isDLWS ? 'brand-purpleDeep' : 'brand-greenDeep',
    vibrant: isDLWS ? 'brand-purpleVibrant' : 'brand-greenVibrant',
    accent: 'brand-gold',
    accentHex: '#C59B27',
  }

  const allPages = getKnowledgeCentrePages(activeBranch)
  const isHubRoot = !topicSlug
  const activePage = isHubRoot ? allPages[0] : getKnowledgeCentrePage(activeBranch, topicSlug)

  if (!activePage) {
    return (
      <div className="pt-40 sm:pt-44 pb-20 min-h-screen text-brand-charcoal">
        <div className="w-[96%] max-w-[1100px] mx-auto px-4 text-center space-y-5">
          <BookOpen className={`w-10 h-10 mx-auto text-${theme.vibrant}`} />
          <h1 className={`font-serif text-3xl font-bold text-${theme.primary}`}>
            Knowledge Centre Topic Not Found
          </h1>
          <p className="text-sm text-brand-muted font-inter max-w-lg mx-auto">
            This resource is not available in the {currentSchool?.name} Knowledge Centre. Explore all available guides below.
          </p>
          <Link
            to={schoolPath(activeBranch, '/knowledge-centre')}
            className={`inline-flex items-center gap-2 bg-${theme.primary} text-white px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-${theme.vibrant} transition-colors`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>View Knowledge Centre</span>
          </Link>
        </div>
      </div>
    )
  }

  const ActiveIcon = ICON_MAP[activePage.iconName] || BookOpen

  return (
    <div className="pt-40 sm:pt-44 pb-16 min-h-screen text-brand-charcoal selection:bg-brand-gold/30">
      <div className="w-[96%] max-w-[1600px] mx-auto px-4 md:px-12 space-y-10">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200/80 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 mb-1">
              <BookOpen className={`w-4 h-4 text-${theme.vibrant}`} />
              <span className={`text-xs uppercase tracking-widest font-extrabold text-${theme.vibrant}`}>
                {currentSchool?.name} Knowledge Centre
              </span>
            </div>
            <h1 className={`font-serif text-2xl sm:text-4xl font-bold text-${theme.primary} leading-tight`}>
              {isHubRoot ? 'Educational Knowledge Platform' : activePage.menuLabel}
            </h1>
            <p className="text-xs sm:text-sm text-brand-muted mt-1.5 font-inter font-medium max-w-3xl">
              {isHubRoot
                ? `Practical guides, learning methodologies, exam preparation, and parent resources curated for ${currentSchool?.name} families.`
                : activePage.metaDescription}
            </p>
          </div>
          <Link
            to={schoolPath(activeBranch)}
            className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-${theme.primary} hover:opacity-80 transition-opacity shrink-0`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {currentSchool?.shortLocation || 'School'} Home</span>
          </Link>
        </div>

        {/* Hub Directory Grid on /knowledge-centre root */}
        {isHubRoot && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {allPages.map((item) => {
              const CardIcon = ICON_MAP[item.iconName] || BookOpen
              const isCurrent = item.slug === activePage.slug
              return (
                <Link
                  key={item.slug}
                  to={schoolPath(activeBranch, `/knowledge-centre/${item.slug}`)}
                  className={`group rounded-2xl border p-5 transition-all duration-300 flex flex-col justify-between gap-3 bg-white ${
                    isCurrent
                      ? isDLWS
                        ? 'border-brand-purpleVibrant shadow-md'
                        : 'border-brand-greenVibrant shadow-md'
                      : 'border-gray-200/80 shadow-sm hover:border-gray-300 hover:shadow-md'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 shrink-0 rounded-xl bg-${theme.primary}/10 text-${theme.primary} flex items-center justify-center`}
                      >
                        <CardIcon className="w-5 h-5" />
                      </div>
                      <h2 className={`font-serif text-base font-bold text-${theme.primary} group-hover:text-${theme.vibrant} transition-colors leading-snug`}>
                        {item.menuLabel}
                      </h2>
                    </div>
                    <p className="text-xs text-brand-muted font-inter leading-relaxed line-clamp-3">
                      {item.metaDescription}
                    </p>
                  </div>
                  <div className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-${theme.vibrant} pt-1`}>
                    <span>Read Guide</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              )
            })}
          </div>
        )}

        {/* Main 2-Column Editorial Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sticky Topic Navigation */}
          <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-[var(--sticky-sidebar-top,9rem)] lg:transition-[top] lg:duration-300 lg:ease-out">
            <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-4 sm:p-5 space-y-3">
              <p className={`text-[11px] uppercase tracking-widest font-extrabold text-${theme.primary} px-2`}>
                Knowledge Centre ({allPages.length} Guides)
              </p>
              <nav aria-label="Knowledge Centre Topics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1">
                {allPages.map((item) => {
                  const NavIcon = ICON_MAP[item.iconName] || BookOpen
                  const isActive = item.slug === activePage.slug
                  return (
                    <Link
                      key={item.slug}
                      to={schoolPath(activeBranch, `/knowledge-centre/${item.slug}`)}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? `bg-${theme.primary} text-white shadow-sm font-bold`
                          : 'text-brand-charcoal hover:bg-gray-50'
                      }`}
                    >
                      <NavIcon className={`w-4 h-4 shrink-0 ${isActive ? 'text-brand-gold' : 'text-gray-400'}`} />
                      <span className="truncate">{item.menuLabel}</span>
                    </Link>
                  )
                })}
              </nav>
            </div>
          </aside>

          {/* Right Content Article */}
          <article className="lg:col-span-8 xl:col-span-9 space-y-8">
            {/* Hero Editorial Card */}
            <div className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-6 sm:p-10 space-y-5">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-2xl bg-${theme.primary}/10 text-${theme.primary} flex items-center justify-center shrink-0`}>
                  <ActiveIcon className="w-5 h-5" />
                </div>
                <span className={`text-xs uppercase tracking-widest font-extrabold text-${theme.vibrant}`}>
                  {activePage.menuLabel}
                </span>
              </div>

              <h2 className={`font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-${theme.primary} leading-tight`}>
                {activePage.heroTitle}
              </h2>

              <div className={`w-14 h-[2.5px] bg-${theme.accent}`}></div>

              <div className="space-y-4 text-sm sm:text-base text-brand-muted font-inter leading-relaxed">
                {activePage.introParagraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </div>

            {/* Structured Topics Grid */}
            {activePage.topics && activePage.topics.length > 0 && (
              <div className="space-y-4">
                <h3 className={`font-serif text-xl sm:text-2xl font-bold text-${theme.primary}`}>
                  {activePage.topicsHeading}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activePage.topics.map((topic, idx) => (
                    <div
                      key={idx}
                      className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-5 sm:p-6 space-y-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-${theme.primary}/10 text-${theme.primary}`}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <h4 className={`font-serif text-base sm:text-lg font-bold text-${theme.primary}`}>
                          {topic.heading}
                        </h4>
                      </div>
                      <p className="text-xs sm:text-sm text-brand-muted font-inter leading-relaxed pt-1">
                        {topic.body}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Additional Guide Blocks */}
            {activePage.guideBlocks && activePage.guideBlocks.length > 0 && (
              <div className="space-y-4">
                {activePage.guideBlocks.map((block, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 sm:p-8 space-y-3"
                  >
                    <h3 className={`font-serif text-xl font-bold text-${theme.primary}`}>
                      {block.heading}
                    </h3>
                    <div className="space-y-3 text-xs sm:text-sm text-brand-muted font-inter leading-relaxed">
                      {block.paragraphs.map((p, pIdx) => (
                        <p key={pIdx}>{p}</p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Explore Tags (when present) */}
            {activePage.exploreTags && activePage.exploreTags.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-5 sm:p-6 flex flex-wrap items-center gap-2">
                <span className={`text-xs uppercase tracking-wider font-extrabold text-${theme.primary} mr-2`}>
                  Explore Related Topics:
                </span>
                {activePage.exploreTags.map((tag, idx) => (
                  <span
                    key={idx}
                    className={`text-xs font-semibold px-3 py-1 rounded-full bg-${theme.primary}/10 text-${theme.primary}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* CTA Card */}
            <div className={`bg-${theme.primary} text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6`}>
              <div className="space-y-1.5">
                <span className={`text-[11px] uppercase tracking-widest font-extrabold text-${theme.accent}`}>
                  {currentSchool?.name}
                </span>
                <p className="font-serif text-lg sm:text-xl font-bold leading-snug">
                  {activePage.ctaText}
                </p>
              </div>
              <Link
                to={schoolPath(activeBranch, '/admissions')}
                className={`inline-flex items-center gap-2 bg-${theme.accent} text-brand-charcoal hover:bg-brand-goldlight px-5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors shrink-0`}
              >
                <span>Admissions Enquiry</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </article>
        </div>
      </div>

      {/* Topic FAQs + JSON-LD Schema as Final Section Before Footer */}
      {activePage.faqs && activePage.faqs.length > 0 && (
        <FaqAccordionSection
          faqs={activePage.faqs}
          eyebrow={`${activePage.menuLabel} FAQs`}
          title="Frequently Asked Questions"
          theme={theme}
          schemaId={`${activeBranch}-kc-${activePage.slug}`}
        />
      )}
    </div>
  )
}
