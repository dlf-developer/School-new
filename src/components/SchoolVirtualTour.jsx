import React from 'react'
import { useSiteData } from '../hooks/useSiteData'
import { useSchoolId } from '../hooks/useSchoolId'
import SmartVideo from './SmartVideo'

export default function SchoolVirtualTour() {
  const schoolId = useSchoolId()
  const { schools } = useSiteData()
  const activeBranch = schoolId && schools[schoolId] ? schoolId : 'dlf-sahibabad'
  const isDLWS = activeBranch === 'dlf-greater-noida'

  const videoId = isDLWS ? 'ZH1-SnSJRac' : 'Gj3QXoCh9y8'
  const title = isDLWS 
    ? 'DLF World School, Greater Noida — Campus Virtual Tour' 
    : 'DLF Public School, Sahibabad — Campus Virtual Tour'

  return (
    <div className={`${schoolId && schools[schoolId] ? 'pt-40 sm:pt-44' : 'pt-24 sm:pt-28'} pb-12 sm:pb-16 min-h-[85vh] flex items-center justify-center bg-transparent text-brand-charcoal selection:bg-brand-gold/30`}>
      <div className="w-[96%] max-w-[1300px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center space-y-2">
          <span className={`text-xs uppercase tracking-widest font-extrabold ${isDLWS ? 'text-brand-purpleVibrant' : 'text-brand-greenVibrant'}`}>
            Campus Experience
          </span>
          <h1 className={`font-serif text-3xl sm:text-4xl font-bold ${isDLWS ? 'text-brand-purpleDeep' : 'text-brand-greenDeep'}`}>
            {title}
          </h1>
        </div>
        <div className="bg-brand-charcoal p-2 sm:p-4 rounded-3xl shadow-2xl border-2 border-brand-gold/40 relative overflow-hidden">
          <div className="relative aspect-video rounded-2xl overflow-hidden bg-black shadow-inner">
            {isDLWS ? (
              <SmartVideo
                src="/media/videos/school-dlws/master.m3u8"
                controls
                autoPlay
                playsInline
                className="w-full h-full object-contain"
              />
            ) : (
              <iframe 
                className="w-full h-full"
                src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&controls=1`}
                title={title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                style={{ border: 'none' }}
              ></iframe>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
