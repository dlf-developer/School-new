import React from 'react'
import { useParams, Link } from 'react-router-dom'
import { useSiteData } from '../hooks/useSiteData'
import { ArrowLeft, Target, Lightbulb, Handshake, Globe2, Quote, Compass } from 'lucide-react'

export default function SchoolPrincipalDesk() {
  const { schoolId } = useParams()
  const { schools } = useSiteData()
  const activeBranch = schoolId && schools[schoolId] ? schoolId : 'dlf-sahibabad'
  const currentSchool = schools[activeBranch]
  const isDLWS = activeBranch === 'dlf-greater-noida'
  
  const theme = currentSchool?.theme || {
    primary: 'brand-greenDeep',
    vibrant: 'brand-greenVibrant',
    accent: 'brand-gold',
    accentHex: '#C59B27'
  }

  const pageTitle = currentSchool?.principalDesk?.title || (isDLWS ? "From the School Head's Desk" : "From the Principal's Desk")
  const leaderDesignation = currentSchool?.principalDesk?.designation || (isDLWS ? "School Head" : "Principal")
  const leaderName = currentSchool?.principalDesk?.leaderName || (isDLWS ? "Ruchi Jain" : "Seema Jerath")

  const dlpsSidebarCards = [
    { Icon: Target,    title: 'No Learner Left Behind',      desc: 'Every child feels seen, heard, valued, and advances with confidence and dignity.' },
    { Icon: Lightbulb, title: 'Thinking Beyond Textbooks',    desc: 'Focus on future-ready skills, innovation, critical thinking, and values-driven education.' },
    { Icon: Handshake, title: 'Home + School Partnership',    desc: 'Equally vital collaboration with parents to raise confident citizens.' },
    { Icon: Globe2,    title: '30 Years of Legacy',           desc: 'Alumni as global changemakers, entrepreneurs, and socially conscious pioneers.' },
  ]

  const dlwsSidebarCards = [
    { Icon: Lightbulb, title: 'Design Thinking & Innovation', desc: 'Developing creative problem-solving and digital-age capabilities in young learners.' },
    { Icon: Target,    title: 'No Learner Left Behind',       desc: 'Personalized mentoring ensuring every learner grows with confidence and purpose.' },
    { Icon: Handshake, title: 'Parent-School Collaboration',  desc: 'Active synergy between home and school to nurture future leaders.' },
    { Icon: Compass,   title: 'Holistic Development',         desc: 'Harmonious blend of academics, sports dynamism, and artistic expression in Greater Noida.' },
  ]

  const sidebarCards = isDLWS ? dlwsSidebarCards : dlpsSidebarCards

  return (
    <div className="pt-40 sm:pt-44 pb-16 min-h-screen text-brand-charcoal selection:bg-brand-gold/30 font-sans">
      <div className="w-[96%] max-w-[1600px] mx-auto px-4 md:px-12 space-y-12">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-6">
          <div>
            <span className={`text-xs uppercase tracking-widest font-extrabold text-${theme.vibrant}`}>A Message From</span>
            <h2 className={`font-serif text-3xl sm:text-4xl font-bold text-${theme.primary}`}>{pageTitle}</h2>
            <p className="text-xs sm:text-sm text-brand-muted mt-1 font-inter font-medium">
              Warm Namaste and a message of learning, character, and vision from the {leaderDesignation}.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link 
              to={`/school/${activeBranch}/leadership`}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-${theme.primary}/20 text-xs font-bold uppercase tracking-wider text-${theme.primary} hover:bg-${theme.primary}/5 transition-colors shadow-sm`}
            >
              <span>Faculty &amp; Leadership</span>
              <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
            </Link>
            <Link 
              to={`/school/${activeBranch}`}
              className={`flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-brand-muted hover:text-${theme.primary} transition-colors`}
            >
              <ArrowLeft className="w-4 h-4" /> Home
            </Link>
          </div>
        </div>

        {/* Portrait + Quote Banner */}
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-3xl border border-gray-150 shadow-md overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Portrait Column */}
            <div className="lg:col-span-5 p-5 sm:p-6 bg-gray-50/70 border-b lg:border-b-0 lg:border-r border-gray-150 flex flex-col items-center justify-center gap-3">
              <div className={`w-full max-w-[360px] aspect-[4/3] rounded-2xl overflow-hidden shadow-lg border-2 ${isDLWS ? 'border-brand-purpleDeep/25' : 'border-brand-gold/40'} bg-white`}>
                <img
                  src={currentSchool?.principalDesk?.image || (isDLWS ? '/media/images/ruchi-jain.webp' : '/media/images/seema-jerath.webp')}
                  alt={`${leaderName} - ${leaderDesignation}, ${currentSchool?.name || 'DLF School'}`}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="text-center">
                <h3 className={`font-serif text-lg sm:text-xl font-bold text-${theme.primary}`}>
                  {leaderName}
                </h3>
                <p className="text-[11px] uppercase tracking-widest font-extrabold text-brand-muted font-inter mt-0.5">
                  {leaderDesignation} &bull; {currentSchool?.name}
                </p>
              </div>
            </div>

            {/* Quote Column */}
            <div className={`lg:col-span-7 bg-${theme.primary}/5 p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-4 relative overflow-hidden`}>
              <div className="absolute right-4 bottom-2 text-gray-200/40 pointer-events-none">
                <Quote className="w-28 h-28 sm:w-32 sm:h-32 rotate-180" />
              </div>
              <h3 className={`font-serif text-xl sm:text-2xl font-bold text-${theme.primary} relative z-10`}>
                {currentSchool?.principalDesk?.title || pageTitle}
              </h3>
              <blockquote className="font-serif italic text-base sm:text-xl text-brand-charcoal leading-relaxed relative z-10">
                {currentSchool?.principalDesk?.quote || (isDLWS 
                  ? '"Every school has a story which is written not merely through the passage of time, but through the lives it shapes, the values it nurtures, and the aspirations it inspires."' 
                  : '"Three decades. Thousands of learners. Countless dreams & Remarkable milestones. As we celebrate this significant milestone, we look back with gratitude at the trust reposed in us by generations of parents, students, educators, and well-wishers who have been an integral part of our journey."'
                )}
              </blockquote>
              <div className="flex items-center gap-3 pt-2 relative z-10">
                <div className={`w-8 h-0.5 bg-${theme.accent}`}></div>
                <span className="text-[10px] uppercase tracking-widest font-extrabold text-brand-muted">
                  {leaderName} | {leaderDesignation} — {currentSchool?.name}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full Message Paragraphs */}
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Main Text Content */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-gray-100 shadow-md p-5 sm:p-8 lg:p-10 space-y-5 sm:space-y-6 text-xs sm:text-sm text-brand-muted font-inter leading-relaxed font-medium">
            {currentSchool?.principalDesk?.paragraphs ? (
              currentSchool.principalDesk.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))
            ) : (
              <>
                <p>
                  We have always believed that education is not about producing successful students alone; it is about nurturing thinkers, innovators, creators, and compassionate citizens. It is about nurturing mindful human beings who recognise their moral obligation towards society and embrace social responsibility.
                </p>
                <p>
                  At the heart of our philosophy lies the belief that every child is unique and has the potential to become a success story—not by fitting into predefined moulds, but by discovering their own strengths, passions, and purpose. Some shine on stage, some in laboratories, some on sports fields, some through ideas, kindness, leadership, or quiet perseverance. Our role is not to place children into boxes, but to help them discover their own light.
                </p>
                <p>
                  We are also committed to creating an inclusive and nurturing environment where every learner feels seen, heard, valued, and inspired to discover their authentic potential. Our ethos of <strong className="text-brand-charcoal">"No Learner Left Behind"</strong> reflects our dedication to ensuring that each child advances with confidence and dignity.
                </p>
                <p>
                  Learning at DLF is not confined to textbooks or report cards. It unfolds through ideas debated passionately, experiments that fail before they succeed, performances that build confidence, community initiatives that nurture empathy, and experiences that teach children to collaborate, reflect, and grow. With a strong focus on future-ready skills, innovation, critical thinking, creativity, and values-driven education, we prepare learners not just for examinations, but for life beyond them.
                </p>
                <p>
                  At the heart of our holistic education philosophy is the whole child — intellectually awakened, emotionally secure, socially aware, and ethically grounded. We strive to create an environment where children feel seen, heard, encouraged, and inspired to ask questions, take initiative, embrace challenges, and become future-ready individuals with humane hearts.
                </p>
                <p>
                  Equally important is the partnership we share with parents, the first teachers in every child's life. When home and school walk together, children learn to walk confidently into the world.
                </p>
                <p className={`font-bold text-${theme.primary} font-serif not-italic text-sm sm:text-base`}>
                  Because long after lessons are forgotten, it is character, compassion, and courage that truly endure.
                </p>
              </>
            )}
          </div>

          {/* Key Philosophy Cards Sidebar */}
          <div className="lg:col-span-4 space-y-4">
            {sidebarCards.map((card, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-3 hover:shadow-md transition-all duration-300">
                <span className={`inline-flex items-center justify-center h-10 w-10 rounded-xl bg-${theme.primary}/10 text-${theme.primary}`}>
                  <card.Icon size={20} strokeWidth={2} />
                </span>
                <h4 className={`font-serif text-sm font-bold text-${theme.primary} leading-snug`}>{card.title}</h4>
                <p className="text-[11px] text-brand-muted font-inter leading-relaxed font-medium">{card.desc}</p>
              </div>
            ))}
          </div>

        </div>

      </div>
    </div>
  )
}
