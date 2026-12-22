import React, { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom'
import Header from './components/Header'
import RouteSeoHead from './components/RouteSeoHead'
import Hero from './components/Hero'
import { getDomainSchoolId, resolveCanonicalPortalUrl } from './utils/portalDomain'
import { useSchoolId } from './hooks/useSchoolId'

const AdminApp = lazy(() => import('./admin/AdminApp'))
const AdminLogin = lazy(() => import('./admin/AdminLogin'))
const MediaVault = lazy(() => import('./admin/sections/MediaVault'))
import Ticker from './components/Ticker'
import Vision from './components/Vision'
import Stats from './components/Stats'
import Curriculum from './components/Curriculum'
import Pillars from './components/Pillars'
import Holistic from './components/Holistic'
import VirtualTour from './components/VirtualTour'
import Admissions from './components/Admissions'
import Testimonials from './components/Testimonials'
import Footer from './components/Footer'
import OurCampus from './components/OurCampus'
import ParentPartners from './components/ParentPartners'
import ScrollToTop from './components/ScrollToTop'
import InteractiveBackground from './components/InteractiveBackground'
import SubtleGradientBackground from './components/SubtleGradientBackground'
import PortalHome from './components/PortalHome'
import Pedagogy from './components/Pedagogy'
import MasterPedagogy from './components/MasterPedagogy'
import WhatSetsUsApart from './components/WhatSetsUsApart'
import Management from './components/Management'
import Awards from './components/Awards'
import CommonPages from './components/CommonPages'
import Disclosures from './components/Disclosures'
import ThinkingSchool from './components/ThinkingSchool'
import VisionMission from './components/VisionMission'
import SchoolLeadership from './components/SchoolLeadership'
import SchoolPrincipalDesk from './components/SchoolPrincipalDesk'
import SchoolHolistic from './components/SchoolHolistic'
import SchoolCounselling from './components/SchoolCounselling'
import SchoolWinning from './components/SchoolWinning'
import SchoolEditorials from './components/SchoolEditorials'
import SchoolAdmissions from './components/SchoolAdmissions'
import UsefulLinks from './components/UsefulLinks'
import ContactHome from './components/ContactHome'
import AdmissionEnquiry from './components/AdmissionEnquiry'

import CbseResults from './components/CbseResults'
import SchoolAcademicResults from './components/SchoolAcademicResults'
import Alumni from './components/Alumni'
import SchoolNews from './components/SchoolNews'
import MandatoryDisclosures from './components/MandatoryDisclosures'
import VideoTestimonials from './components/VideoTestimonials'
import SchoolVirtualTour from './components/SchoolVirtualTour'
import SchoolBlogListing from './components/school/blogs/SchoolBlogListing'
import SchoolBlogDetail from './components/school/blogs/SchoolBlogDetail'
import SchoolKnowledgeCentre from './components/school/knowledge-centre/SchoolKnowledgeCentre'
import FaqAccordionSection from './components/school/shared/FaqAccordionSection'
import { useSiteData } from './hooks/useSiteData'
import { dlpsHomeFaqs } from './data/schools/dlps/homeSeoContent'
import { dlwsHomeFaqs } from './data/schools/dlws/homeSeoContent'
import { masterHomeFaqs } from './data/masterHomeSeoContent'

// Premium Section Separator Component
function SectionSeparator() {
  return (
    <div className="w-[90%] max-w-[1400px] mx-auto  flex items-center justify-center gap-4 pointer-events-none select-none">
      <div className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent to-brand-gold/40"></div>
      <div className="w-2 h-2 bg-brand-gold rotate-45 border border-brand-greenDeep/10 shadow-sm shrink-0"></div>
      <div className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent to-brand-gold/40"></div>
    </div>
  )
}

// Master Home page sections aggregator matching exact section order from design spec:
// 1st Section – Video (Hero)
// 2nd Section – School Awards
// 3rd Section – Our Pedagogy
// 4th Section – Our Schools
// 5th Section – What Sets Us Apart
// 6th Section – Admissions 
// 7th Section – Contact Us
function MasterHome() {
  return (
    <>
      {/* 1st Section – Video Hero (no glass, full-bleed) */}
      <Hero />
      <Ticker />

      {/* 2nd Section – Our Schools (Right below Video) */}
      <PortalHome />

      <SectionSeparator />

      {/* Stats Counters */}
      <Stats isMaster={true} />

      <SectionSeparator />

      {/* School Awards */}
      <SchoolWinning isHomePage={true} />

      <SectionSeparator />

      {/* School Video Testimonials */}
      <VideoTestimonials schoolName="DLF Schools" />

      <SectionSeparator />

      {/* Our Pedagogy */}
      <MasterPedagogy />

      <SectionSeparator />

      {/* What sets us apart (Preview mode) */}
      <WhatSetsUsApart isPreview={true} />

      <SectionSeparator />

      {/* Admissions */}
      <Admissions />

      <SectionSeparator />

      {/* Contact Us */}
      <ContactHome />

      <SectionSeparator />

      {/* Frequently Asked Questions (Final Section Before Footer) */}
      <FaqAccordionSection
        faqs={masterHomeFaqs}
        eyebrow="Frequently Asked Questions"
        title="Frequently Asked Questions About Darbari Lal Foundation"
        subtitle="Key answers about Darbari Lal Foundation, its schools, and the admission enquiry process."
        theme={{
          primary: 'brand-masterDeep',
          vibrant: 'brand-gold',
          accent: 'brand-gold',
        }}
        schemaId="master-home-faqs"
      />
    </>
  )
}

// Home page sections aggregator for dynamic individual school branches
function Home() {
  const schoolId = useSchoolId()
  const { schools } = useSiteData()
  const activeBranch = schoolId && schools[schoolId] ? schoolId : 'dlf-sahibabad'
  const isDLWS = activeBranch === 'dlf-greater-noida'
  const currentSchool = schools[activeBranch]
  const theme = currentSchool?.theme || {
    primary: isDLWS ? 'brand-purpleDeep' : 'brand-greenDeep',
    vibrant: isDLWS ? 'brand-purpleVibrant' : 'brand-greenVibrant',
    accent: 'brand-gold',
  }

  return (
    <>
      <Hero />
      <Ticker />
      <Vision />
      <Stats />
      <CbseResults />
      <VideoTestimonials />
      <Curriculum isHomePage={true} />
      <Holistic />
      <VirtualTour />
      <Admissions />
      <FaqAccordionSection
        faqs={isDLWS ? dlwsHomeFaqs : dlpsHomeFaqs}
        eyebrow="Frequently Asked Questions"
        title={`Questions Parents Ask About ${currentSchool?.name || 'Our School'}`}
        subtitle={
          isDLWS
            ? 'Helpful answers for families evaluating schools in Greater Noida and Noida.'
            : 'Helpful answers for families exploring schools in Ghaziabad and Rajendra Nagar.'
        }
        theme={theme}
        schemaId={`${activeBranch}-home-faqs`}
      />
    </>
  )
}

function LegacyHtmlBlogRedirect() {
  const { pathname, search, hash } = useLocation()
  const clean = pathname
    .replace(/\/blog\.html$/i, '/blogs')
    .replace(/\/blog\/([^/]+)\.html$/i, '/blogs/$1')
  return <Navigate to={`${clean}${search}${hash}`} replace />
}

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [displayLocation, setDisplayLocation] = useState(location)
  const [progress, setProgress] = useState(0)
  const [isTransitioning, setIsTransitioning] = useState(false)

  const displayLocationRef = useRef(displayLocation)
  const domainSchoolId = getDomainSchoolId()
  const canonicalRedirectUrl = resolveCanonicalPortalUrl(
    location.pathname,
    location.search,
    location.hash
  )

  useEffect(() => {
    if (!canonicalRedirectUrl) return
    if (/^https?:\/\//i.test(canonicalRedirectUrl)) {
      window.location.replace(canonicalRedirectUrl)
    } else {
      navigate(canonicalRedirectUrl, { replace: true })
    }
  }, [canonicalRedirectUrl, navigate])

  const isAdminRoute =
    displayLocation.pathname.startsWith('/admin') ||
    displayLocation.pathname.startsWith('/media-vault')

  useEffect(() => {
    if (canonicalRedirectUrl) return
    const prevPath = displayLocationRef.current.pathname
    const nextPath = location.pathname

    if (nextPath !== prevPath) {
      setIsTransitioning(true)
      setProgress(20)

      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(interval)
            return 90
          }
          return prev + 10
        })
      }, 50)

      const switchTimeout = setTimeout(() => {
        setDisplayLocation(location)
        displayLocationRef.current = location
        setProgress(100)
      }, 450)

      const fadeOutTimeout = setTimeout(() => {
        setIsTransitioning(false)
      }, 750)

      const resetTimeout = setTimeout(() => {
        setProgress(0)
      }, 1050)

      return () => {
        clearInterval(interval)
        clearTimeout(switchTimeout)
        clearTimeout(fadeOutTimeout)
        clearTimeout(resetTimeout)
      }
    } else {
      setDisplayLocation(location)
      displayLocationRef.current = location
    }
  }, [location, canonicalRedirectUrl])

  if (canonicalRedirectUrl) {
    return null
  }

  return (
    <>
      {/* Interactive Canvas Background Layer */}
      {/* <InteractiveBackground /> */}
      <SubtleGradientBackground fixed={true} />

      {/* Glowing Top Progress Loader */}
      {progress > 0 && (
        <div 
          className="fixed top-0 left-0 h-[3px] bg-gradient-to-r from-brand-gold via-brand-goldlight to-brand-greenVibrant shadow-[0_0_15px_rgba(197,155,39,0.8),_0_0_5px_rgba(0,158,73,0.5)] z-[100000]" 
          style={{ 
            width: `${progress}%`,
            opacity: progress > 0 ? (isTransitioning ? 1 : 0) : 0,
            transition: progress === 0 
              ? 'none' 
              : 'width 300ms cubic-bezier(0.4, 0, 0.2, 1), opacity 300ms ease-in-out'
          }}
        ></div>
      )}
      
      <div className="isolate relative z-10">
        <RouteSeoHead />
        <ScrollToTop displayLocation={displayLocation} />
        {!isAdminRoute && <Header />}
        <Routes location={displayLocation}>
          {/* Admin Panel */}
          <Route path="/admin/login" element={
            <Suspense fallback={<div className="min-h-screen bg-[#06060a]"/>}>
              <AdminLogin />
            </Suspense>
          } />
          <Route path="/admin/*" element={
            <Suspense fallback={<div className="min-h-screen bg-[#06060a]"/>}>
              <AdminApp />
            </Suspense>
          } />
          <Route path="/media-vault" element={
            <Suspense fallback={<div className="min-h-screen bg-slate-950"/>}>
              <MediaVault standalone={true} />
            </Suspense>
          } />

          {/* Unified Master Home or Domain-Bound School Home */}
          <Route path="/" element={domainSchoolId ? <Home /> : <MasterHome />} />

          {/* Dedicated School Domain Clean Routes (e.g. dlps.co.in/campus, dlps.co.in/admissions) */}
          {domainSchoolId && (
            <>
              <Route path="/campus" element={<OurCampus />} />
              <Route path="/leadership" element={<SchoolLeadership />} />
              <Route path="/principal-desk" element={<SchoolPrincipalDesk />} />
              <Route path="/admissions" element={<SchoolAdmissions />} />
              <Route path="/curriculum" element={<Curriculum />} />
              <Route path="/curriculum/academic-results" element={<SchoolAcademicResults />} />
              <Route path="/curriculum/:pathway" element={<Curriculum />} />
              <Route path="/academic-results" element={<Navigate to="/curriculum/academic-results" replace />} />
              <Route path="/holistic-learning" element={<SchoolHolistic />} />
              <Route path="/holistic-learning/:sectionId" element={<SchoolHolistic />} />
              <Route path="/virtual-tour" element={<SchoolVirtualTour />} />
              <Route path="/winning-school" element={<SchoolWinning />} />
              <Route path="/editorials" element={<SchoolEditorials />} />
              <Route path="/blogs" element={<SchoolBlogListing />} />
              <Route path="/blogs/:slug" element={<SchoolBlogDetail />} />
              <Route path="/blog.html" element={<Navigate to="/blogs" replace />} />
              <Route path="/blog/:slugHtml" element={<LegacyHtmlBlogRedirect />} />
              <Route path="/knowledge-centre" element={<SchoolKnowledgeCentre />} />
              <Route path="/knowledge-centre/:topicSlug" element={<SchoolKnowledgeCentre />} />
              <Route path="/disclosures" element={<Disclosures />} />
              <Route path="/useful-links" element={<UsefulLinks />} />
              <Route path="/contact" element={<CommonPages />} />
              <Route path="/counselling" element={<SchoolCounselling />} />
              <Route path="/about-us/our-campus" element={<Navigate to="/campus" replace />} />
            </>
          )}

          {/* Common Pages */}
          <Route path="/philosophy" element={<Navigate to="/thinking-school" replace />} />
          <Route path="/thinking-school" element={<ThinkingSchool />} />
          <Route path="/vision-mission" element={<VisionMission />} />
          <Route path="/parent-partners" element={<ParentPartners />} />
          <Route path="/pedagogy" element={<Pedagogy />} />
          <Route path="/pedagogy/:stageId" element={<Pedagogy />} />
          <Route path="/what-sets-us-apart" element={<WhatSetsUsApart />} />
          <Route path="/management" element={<Management />} />
          <Route path="/awards" element={<Awards />} />
          <Route path="/news" element={<SchoolNews />} />
          <Route path="/alumni" element={<Alumni />} />
          <Route path="/careers" element={<CommonPages />} />
          <Route path="/counselling" element={<SchoolCounselling />} />
          <Route path="/dlf-sahibabad/counselling" element={<Navigate to="/counselling" replace />} />
          <Route path="/contact" element={<CommonPages />} />
          <Route path="/useful-links" element={<UsefulLinks />} />
          <Route path="/admission-enquiry" element={<AdmissionEnquiry />} />
          {!domainSchoolId && (
            <Route path="/admissions" element={<Navigate to="/admission-enquiry" replace />} />
          )}
          <Route path="/mandatory-disclosures" element={<MandatoryDisclosures />} />

          {/* Dynamic Branch Routes */}
          <Route path="/school/:schoolId" element={<Home />} />
          <Route path="/school/:schoolId/campus" element={<OurCampus />} />
          <Route path="/school/:schoolId/leadership" element={<SchoolLeadership />} />
          <Route path="/school/:schoolId/principal-desk" element={<SchoolPrincipalDesk />} />
          <Route path="/school/:schoolId/admissions" element={<SchoolAdmissions />} />
          <Route path="/school/:schoolId/curriculum" element={<Curriculum />} />
          <Route path="/school/:schoolId/curriculum/academic-results" element={<SchoolAcademicResults />} />
          <Route path="/school/:schoolId/curriculum/:pathway" element={<Curriculum />} />
          <Route path="/school/:schoolId/academic-results" element={<Navigate to="/school/:schoolId/curriculum/academic-results" replace />} />
          <Route path="/school/:schoolId/holistic-learning" element={<SchoolHolistic />} />
          <Route path="/school/:schoolId/holistic-learning/:sectionId" element={<SchoolHolistic />} />
          <Route path="/virtual-tour" element={<SchoolVirtualTour />} />
          <Route path="/school/:schoolId/virtual-tour" element={<SchoolVirtualTour />} />
          <Route path="/school/:schoolId/winning-school" element={<SchoolWinning />} />
          <Route path="/school/:schoolId/editorials" element={<SchoolEditorials />} />
          <Route path="/school/:schoolId/blogs" element={<SchoolBlogListing />} />
          <Route path="/school/:schoolId/blogs/:slug" element={<SchoolBlogDetail />} />
          <Route path="/school/:schoolId/blog.html" element={<LegacyHtmlBlogRedirect />} />
          <Route path="/school/:schoolId/blog/:slugHtml" element={<LegacyHtmlBlogRedirect />} />
          <Route path="/school/:schoolId/knowledge-centre" element={<SchoolKnowledgeCentre />} />
          <Route path="/school/:schoolId/knowledge-centre/:topicSlug" element={<SchoolKnowledgeCentre />} />
          <Route path="/school/:schoolId/disclosures" element={<Disclosures />} />
          <Route path="/school/:schoolId/useful-links" element={<UsefulLinks />} />
          <Route path="/school/:schoolId/contact" element={<CommonPages />} />

          {/* Redirects for legacy/direct paths to Sahibabad default */}
          {!domainSchoolId && (
            <>
              <Route path="/curriculum" element={<Navigate to="/school/dlf-sahibabad/curriculum" replace />} />
              <Route path="/curriculum/cbse" element={<Navigate to="/school/dlf-sahibabad/curriculum/cbse" replace />} />
              <Route path="/curriculum/cambridge" element={<Navigate to="/school/dlf-sahibabad/curriculum/cambridge" replace />} />
              <Route path="/curriculum/academic-results" element={<Navigate to="/school/dlf-sahibabad/curriculum/academic-results" replace />} />
              <Route path="/academic-results" element={<Navigate to="/school/dlf-sahibabad/curriculum/academic-results" replace />} />
              <Route path="/about-us/our-campus" element={<Navigate to="/school/dlf-sahibabad/campus" replace />} />
            </>
          )}
          <Route path="/about-us/parent-as-partners" element={<Navigate to="/parent-partners" replace />} />
        </Routes>
        {!isAdminRoute && <Footer />}
      </div>
    </>
  )
}
