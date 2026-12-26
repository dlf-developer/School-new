'use client'

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  LayoutDashboard,
  School,
  Megaphone,
  BarChart3,
  Columns,
  MessageSquareQuote,
  Users2,
  Brain,
  Target,
  Handshake,
  Trophy,
  LogOut,
  ExternalLink,
  ChevronRight,
  Newspaper,
  Image as ImageIcon,
  Video,
  Database,
  ShieldCheck,
  HelpCircle,
  Award,
  FileText,
  FileCheck,
  Inbox,
  Menu,
  X,
  AlertCircle,
  RefreshCw,
  Settings2,
  Globe,
} from 'lucide-react'

import { SiteDataProvider, useSiteDataContext } from './context/SiteDataContext'
import { FeedbackProvider, useFeedback } from './context/FeedbackContext'
import { isAnyAdminModalOpen } from './components/AdminModal'
import DashboardOverview from './sections/DashboardOverview'
import SchoolsEditor from './sections/SchoolsEditor'
import TickerEditor from './sections/TickerEditor'
import StatsEditor from './sections/StatsEditor'
import PillarsEditor from './sections/PillarsEditor'
import TestimonialsEditor from './sections/TestimonialsEditor'
import VideoTestimonialsEditor from './sections/VideoTestimonialsEditor'
import ManagementEditor from './sections/ManagementEditor'
import ThinkingSchoolEditor from './sections/ThinkingSchoolEditor'
import VisionMissionEditor from './sections/VisionMissionEditor'
import ParentPartnersEditor from './sections/ParentPartnersEditor'
import AwardsEditor from './sections/AwardsEditor'
import NewsEditor from './sections/NewsEditor'
import MediaLibraryEditor from './sections/MediaLibraryEditor'
import AccountSecurityEditor from './sections/AccountSecurityEditor'
import FaqsEditor from './sections/FaqsEditor'
import AchievementsEditor from './sections/AchievementsEditor'
import BlogsEditor from './sections/BlogsEditor'
import DisclosuresEditor from './sections/DisclosuresEditor'
import SubmissionsEditor from './sections/SubmissionsEditor'
import AcademicResultsEditor from './sections/AcademicResultsEditor'
import SiteSettingsEditor from './sections/SiteSettingsEditor'
import SeoManagerEditor from './sections/SeoManagerEditor'

const ALL_SECTIONS = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, component: DashboardOverview, category: 'Overview' },
  { id: 'schools', label: 'Branch Schools', icon: School, component: SchoolsEditor, category: 'School Branches' },
  { id: 'academicResults', label: 'Academic Results', icon: Trophy, component: AcademicResultsEditor, category: 'School Branches' },
  { id: 'faqs', label: 'FAQs Manager', icon: HelpCircle, component: FaqsEditor, category: 'School Branches' },
  { id: 'achievements', label: 'Achievements & Winning', icon: Award, component: AchievementsEditor, category: 'School Branches' },
  { id: 'blogs', label: 'School Blogs', icon: FileText, component: BlogsEditor, category: 'School Branches' },
  { id: 'disclosures', label: 'Statutory Disclosures', icon: FileCheck, component: DisclosuresEditor, category: 'School Branches' },
  { id: 'submissions', label: 'Counselling Inbox', icon: Inbox, component: SubmissionsEditor, category: 'School Branches' },
  { id: 'thinkingSchool', label: 'Thinking School', icon: Brain, component: ThinkingSchoolEditor, category: 'Master Pages', masterOnly: true },
  { id: 'visionMission', label: 'Vision & Mission', icon: Target, component: VisionMissionEditor, category: 'Master Pages', masterOnly: true },
  { id: 'parentPartners', label: 'Parent Partners', icon: Handshake, component: ParentPartnersEditor, category: 'Master Pages', masterOnly: true },
  { id: 'awards', label: 'Master Awards', icon: Trophy, component: AwardsEditor, category: 'Master Pages', masterOnly: true },
  { id: 'news', label: 'News & Press', icon: Newspaper, component: NewsEditor, category: 'Master Pages', masterOnly: true },
  { id: 'management', label: 'Management Team', icon: Users2, component: ManagementEditor, category: 'Shared Sections', masterOnly: true },
  { id: 'pillars', label: 'Pillars (Apart)', icon: Columns, component: PillarsEditor, category: 'Shared Sections', masterOnly: true },
  { id: 'stats', label: 'Key Statistics', icon: BarChart3, component: StatsEditor, category: 'Shared Sections', masterOnly: true },
  { id: 'ticker', label: 'Marquee Ticker', icon: Megaphone, component: TickerEditor, category: 'Shared Sections', masterOnly: true },
  { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote, component: TestimonialsEditor, category: 'Shared Sections', masterOnly: true },
  { id: 'videoTestimonials', label: 'Video Testimonials', icon: Video, component: VideoTestimonialsEditor, category: 'Shared Sections', masterOnly: true },
  { id: 'mediaLibrary', label: 'Media Library', icon: ImageIcon, component: MediaLibraryEditor, category: 'Assets' },
  { id: 'siteSettings', label: 'Site Settings', icon: Settings2, component: SiteSettingsEditor, category: 'System' },
  { id: 'seoManager', label: 'SEO Manager', icon: Globe, component: SeoManagerEditor, category: 'System' },
  { id: 'accountSecurity', label: 'Account & Security', icon: ShieldCheck, component: AccountSecurityEditor, category: 'System' },
]

const CATEGORY_ORDER = ['Overview', 'School Branches', 'Master Pages', 'Shared Sections', 'Assets', 'System']

function getScopeLabel(user) {
  if (!user || user.role === 'superadmin' || user.schoolScope === 'all') return 'All Sites'
  if (user.schoolScope === 'dlf-sahibabad') return 'DLPS Only'
  if (user.schoolScope === 'dlf-greater-noida') return 'DLWS Only'
  if (user.schoolScope === 'master') return 'Master Only'
  return user.schoolScope
}

function AdminWorkspace({ user }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { confirm } = useFeedback()
  const {
    isLoading: isDataLoading,
    loadError,
    hasFetched,
    hasUnsavedChanges,
    setSectionDirty,
    refresh,
  } = useSiteDataContext()

  const isBranchScopedEditor =
    user?.role !== 'superadmin' &&
    ['dlf-sahibabad', 'dlf-greater-noida'].includes(user?.schoolScope)

  const sections = useMemo(
    () => ALL_SECTIONS.filter((sec) => !(isBranchScopedEditor && sec.masterOnly)),
    [isBranchScopedEditor]
  )

  const categories = useMemo(
    () => CATEGORY_ORDER.filter((cat) => sections.some((s) => s.category === cat)),
    [sections]
  )

  const tabParam = searchParams.get('tab')
  const [activeSection, setActiveSection] = useState(() => {
    if (tabParam && sections.some((s) => s.id === tabParam)) return tabParam
    return sections[0]?.id || 'schools'
  })
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  // Validate URL ?tab= against allowed RBAC sections on initial load or query change
  useEffect(() => {
    if (!tabParam) return
    const allowed = sections.find((s) => s.id === tabParam)
    if (allowed) {
      setActiveSection((prev) => (prev === allowed.id ? prev : allowed.id))
    } else {
      const fallback = sections[0]?.id || 'schools'
      setActiveSection(fallback)
      router.replace(`/admin?tab=${fallback}`, { scroll: false })
    }
  }, [tabParam, sections, router])

  // Warn before closing or reloading browser tab with unsaved changes
  useEffect(() => {
    if (!hasUnsavedChanges) return
    const handleBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges])

  // Global Cmd/Ctrl + S shortcut -> dispatch to active SaveBar (only when no modal is open)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        if (isAnyAdminModalOpen()) return
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('dlf-admin-save'))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleLogout = useCallback(async () => {
    if (hasUnsavedChanges) {
      const ok = await confirm({
        title: 'Unsaved Changes',
        message: 'You have unsaved changes. Sign out and discard them?',
        confirmLabel: 'Sign Out',
        cancelLabel: 'Stay Here',
        tone: 'danger',
      })
      if (!ok) return
    }
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // Proceed even if request fails
    }
    router.push('/admin/login')
  }, [hasUnsavedChanges, confirm, router])

  const handleSelectSection = useCallback(
    async (id) => {
      if (id === activeSection) {
        setIsSidebarOpen(false)
        return
      }
      if (hasUnsavedChanges) {
        const ok = await confirm({
          title: 'Discard Unsaved Changes?',
          message: 'You have unsaved changes in this section. Switch tabs and discard them?',
          confirmLabel: 'Discard & Switch',
          cancelLabel: 'Keep Editing',
          tone: 'danger',
        })
        if (!ok) {
          setIsSidebarOpen(false)
          return
        }
      }
      setSectionDirty(activeSection, false)
      setActiveSection(id)
      setIsSidebarOpen(false)
      router.replace(`/admin?tab=${id}`, { scroll: false })
    },
    [activeSection, hasUnsavedChanges, confirm, setSectionDirty, router]
  )

  const activeMeta = sections.find((s) => s.id === activeSection) || sections[0]
  const ActiveComponent = activeMeta?.component || SchoolsEditor

  return (
    <div className="min-h-screen bg-brand-bg text-brand-charcoal flex font-sans">
      {/* Mobile Drawer Backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-brand-charcoal/40 z-30 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Forest Green Sidebar matching DLF Schools Header/Footer Identity */}
      <aside
        className={`w-68 max-w-[82vw] lg:w-64 bg-brand-greenDeep text-white flex flex-col fixed inset-y-0 left-0 z-40 shadow-xl transition-transform duration-200 ease-out lg:translate-x-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Crest & Brand Identity */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-white shadow-sm flex items-center justify-center p-1 shrink-0">
              <img
                src="/media/images/dlf-crest.webp"
                alt="DLF Schools Crest"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold tracking-tight text-white truncate">
                DLF Schools Admin
              </h1>
              <p className="text-[11px] text-brand-goldlight font-medium truncate">
                Darbari Lal Foundation
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Categorized Navigation */}
        <nav className="flex-1 px-3 py-5 overflow-y-auto space-y-5 no-scrollbar">
          {categories.map((catName) => (
            <div key={catName} className="space-y-1">
              <span className="block text-[11px] font-semibold text-white/60 px-3 mb-1">
                {catName}
              </span>
              <div className="space-y-0.5">
                {sections
                  .filter((s) => s.category === catName)
                  .map((s) => {
                    const Icon = s.icon
                    const isActive = activeSection === s.id
                    return (
                      <button
                        key={s.id}
                        onClick={() => handleSelectSection(s.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-white text-brand-greenDeep shadow-sm'
                            : 'text-white/85 hover:text-white hover:bg-white/10'
                        }`}
                        type="button"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-brand-greenDeep' : 'text-white/65'
                            }`}
                          />
                          <span className="truncate">{s.label}</span>
                        </span>
                        {isActive && (
                          <ChevronRight className="h-3.5 w-3.5 text-brand-greenDeep shrink-0" />
                        )}
                      </button>
                    )
                  })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-white/10 space-y-2 bg-[#22421e]">
          <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/10">
            <p className="text-[10px] text-white/65 font-medium">Signed in as</p>
            <p className="text-xs font-semibold text-white truncate">
              {user?.email || 'admin@dlfschools.com'}
            </p>
          </div>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 px-3 rounded-xl bg-brand-gold hover:bg-brand-goldlight text-brand-charcoal flex items-center justify-center gap-2 text-xs font-bold transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Visit Live Site
          </a>

          <button
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-red-600 text-white border border-white/15 flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer"
            type="button"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="flex-1 lg:ml-64 min-h-screen bg-brand-bg min-w-0 flex flex-col">
        {/* Crisp White Top Bar matching public Floating Navbar */}
        <header className="h-16 border-b border-brand-greenDeep/10 px-4 sm:px-8 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-20 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-xl border border-gray-200 text-brand-charcoal hover:bg-brand-bg cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-brand-muted font-medium hidden sm:inline">
                {activeMeta?.category || 'Administration'}
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-brand-muted/60 hidden sm:inline shrink-0" />
              <span className="text-brand-greenDeep font-bold truncate">
                {activeMeta?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-brand-bg border border-gray-200 text-brand-charcoal">
              {getScopeLabel(user)}
            </span>

            {loadError && !hasFetched ? (
              <button
                type="button"
                onClick={refresh}
                className="inline-flex items-center gap-1.5 text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-full font-semibold hover:bg-red-100 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Connection
              </button>
            ) : isDataLoading && !hasFetched ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-brand-muted bg-brand-bg border border-gray-200 px-3 py-1.5 rounded-full font-semibold">
                <Database className="h-3.5 w-3.5" />
                Loading...
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-brand-greenDeep bg-brand-greenDeep/8 border border-brand-greenDeep/15 px-3 py-1.5 rounded-full font-semibold">
                <Database className="h-3.5 w-3.5 text-brand-greenDeep" />
                Connected
              </span>
            )}
          </div>
        </header>

        {/* Connection Warning Banner */}
        {loadError && !hasFetched && (
          <div className="mx-4 sm:mx-8 mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>
                <strong>Database sync unavailable:</strong> {loadError} Saving is temporarily paused so stored data is not overwritten.
              </span>
            </div>
            <button
              type="button"
              onClick={refresh}
              className="px-3 py-1 rounded-lg bg-white border border-red-200 text-red-700 font-semibold hover:bg-red-100 shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Editor Area */}
        <div className="flex-1 p-4 sm:p-8 pb-28 max-w-6xl w-full mx-auto">
          <ActiveComponent currentUser={user} onNavigateSection={handleSelectSection} />
        </div>
      </main>
    </div>
  )
}

export default function AdminApp() {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [isVerifying, setIsVerifying] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    fetch('/api/auth/me', { signal: controller.signal, cache: 'no-store' })
      .then((res) => {
        if (!res.ok) {
          if (!cancelled) router.replace('/admin/login')
          return null
        }
        return res.json()
      })
      .then((data) => {
        if (!cancelled && data?.user) {
          setUser(data.user)
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return
        if (!cancelled) router.replace('/admin/login')
      })
      .finally(() => {
        if (!cancelled) setIsVerifying(false)
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [router])

  if (isVerifying) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center text-brand-muted font-sans">
        <div className="flex items-center gap-3 bg-white border border-brand-greenDeep/10 px-6 py-4 rounded-2xl shadow-sm">
          <div className="w-5 h-5 border-2 border-brand-greenDeep border-t-transparent rounded-full animate-spin" />
          <span className="text-xs uppercase tracking-wider font-semibold text-brand-charcoal">
            Verifying admin session...
          </span>
        </div>
      </div>
    )
  }

  return (
    <FeedbackProvider>
      <SiteDataProvider>
        <AdminWorkspace user={user} />
      </SiteDataProvider>
    </FeedbackProvider>
  )
}
