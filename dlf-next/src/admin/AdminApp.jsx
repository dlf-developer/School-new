'use client'

import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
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
  Lock,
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
  Inbox
} from 'lucide-react'

// Import all editors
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

export default function AdminApp() {
  const navigate = useNavigate()
  const [activeSection, setActiveSection] = useState('schools')
  const [user, setUser] = useState(null)
  const [isVerifying, setIsVerifying] = useState(true)

  // Real Backend Auth Guard
  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => {
        if (!res.ok) {
          navigate('/admin/login')
        } else {
          return res.json()
        }
      })
      .then(data => {
        if (data?.user) {
          setUser(data.user)
        }
      })
      .catch(() => {
        navigate('/admin/login')
      })
      .finally(() => {
        setIsVerifying(false)
      })
  }, [navigate])

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // Proceed even if request fails
    }
    navigate('/admin/login')
  }

  const isBranchScopedEditor =
    user?.role !== 'superadmin' &&
    ['dlf-sahibabad', 'dlf-greater-noida'].includes(user?.schoolScope)

  const sections = [
    { id: 'schools', label: 'Branch Schools', icon: School, component: SchoolsEditor, category: 'School Branches' },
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
    { id: 'accountSecurity', label: 'Account & Security', icon: ShieldCheck, component: AccountSecurityEditor, category: 'System' }
  ].filter((sec) => !(isBranchScopedEditor && sec.masterOnly))

  const ActiveComponent = sections.find(s => s.id === activeSection)?.component || SchoolsEditor
  const categories = ['School Branches', 'Master Pages', 'Shared Sections', 'Assets', 'System'].filter(
    (cat) => sections.some((s) => s.category === cat)
  )

  if (isVerifying) {
    return (
      <div className="min-h-screen bg-[#07070c] flex items-center justify-center text-gray-400 font-sans">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-brand-gold border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs uppercase tracking-widest font-semibold">Verifying Secure Admin Session...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#07070c] text-white flex font-sans select-none overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-[#0a0a10] border-r border-gray-800/80 flex flex-col fixed h-screen z-30 shrink-0">
        {/* Brand/Logo Area */}
        <div className="p-6 border-b border-gray-800/80 flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-r from-brand-gold to-yellow-600 flex items-center justify-center text-black font-bold">
            D
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
              DLF CMS <span className="text-[10px] bg-brand-gold/15 text-brand-gold px-1.5 py-0.5 rounded border border-brand-gold/30">Next.js</span>
            </h1>
            <p className="text-[10px] text-emerald-400 font-semibold uppercase tracking-widest mt-0.5 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              MongoDB Active
            </p>
          </div>
        </div>

        {/* Navigation items by category */}
        <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-6 scrollbar-thin">
          {categories.map(catName => (
            <div key={catName} className="space-y-1.5">
              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-widest px-3">
                {catName}
              </span>
              <div className="space-y-1">
                {sections
                  .filter(s => s.category === catName)
                  .map(s => {
                    const Icon = s.icon
                    const isActive = activeSection === s.id
                    return (
                      <button
                        key={s.id}
                        onClick={() => setActiveSection(s.id)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all group ${
                          isActive
                            ? 'bg-brand-gold/10 border border-brand-gold/40 text-brand-gold shadow-[0_0_12px_rgba(197,155,39,0.1)]'
                            : 'border border-transparent text-gray-400 hover:text-gray-200 hover:bg-gray-800/40'
                        }`}
                        type="button"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className={`h-4 w-4 transition-colors ${isActive ? 'text-brand-gold' : 'text-gray-500 group-hover:text-gray-400'}`} />
                          {s.label}
                        </span>
                        <ChevronRight className={`h-3 w-3 transition-transform ${isActive ? 'text-brand-gold translate-x-0.5' : 'text-transparent group-hover:text-gray-600'}`} />
                      </button>
                    )
                  })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer Controls */}
        <div className="p-4 border-t border-gray-800/80 space-y-2 bg-[#09090e]">
          <div className="px-3 py-2 rounded-lg bg-gray-900/80 border border-gray-800/60 mb-2">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">Logged in as</p>
            <p className="text-xs font-semibold text-gray-200 truncate">{user?.email || 'admin@dlfschools.com'}</p>
          </div>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2 px-3 rounded-lg bg-black/40 border border-gray-800 text-gray-400 hover:text-white hover:border-gray-700 flex items-center justify-center gap-2 text-[11px] font-semibold tracking-wide transition-all"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Visit Live Site
          </a>

          <button
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 hover:text-red-300 flex items-center justify-center gap-2 text-[11px] font-semibold tracking-wide transition-all"
            type="button"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Workspace Layout */}
      <main className="flex-1 ml-64 min-h-screen bg-[#07070c] overflow-y-auto">
        {/* Workspace Top Header */}
        <header className="h-16 border-b border-gray-800/60 px-8 flex items-center justify-between sticky top-0 bg-[#07070c]/80 backdrop-blur-md z-20">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-400">
            <span>Administration</span>
            <ChevronRight className="h-3.5 w-3.5 text-gray-600" />
            <span className="text-gray-200 uppercase tracking-wider font-bold">
              {sections.find(s => s.id === activeSection)?.label}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-emerald-400 flex items-center gap-1.5 bg-emerald-950/30 border border-emerald-800/40 px-3 py-1.5 rounded-lg font-semibold uppercase tracking-wider">
              <Database className="h-3.5 w-3.5 text-emerald-400" />
              Dynamic DB Sync
            </span>
            <span className="text-xs text-gray-400 flex items-center gap-1.5 bg-gray-900 px-3 py-1.5 rounded-lg border border-gray-800 font-semibold uppercase tracking-wider">
              <Lock className="h-3 w-3 text-brand-gold animate-pulse" />
              JWT Cookie Guard
            </span>
          </div>
        </header>

        {/* Editor Wrapper Content Area */}
        <div className="p-8 max-w-5xl mx-auto">
          <ActiveComponent currentUser={user} />
        </div>
      </main>
    </div>
  )
}
