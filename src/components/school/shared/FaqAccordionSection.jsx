import React, { useEffect, useState } from 'react'
import { ChevronDown, HelpCircle } from 'lucide-react'

/**
 * Reusable accessible FAQ Accordion Section with dynamic FAQPage JSON-LD schema.
 */
export default function FaqAccordionSection({
  faqs = [],
  eyebrow = 'Frequently Asked Questions',
  title = 'Answers for Parents & Families',
  subtitle = '',
  theme = {
    primary: 'brand-greenDeep',
    vibrant: 'brand-greenVibrant',
    accent: 'brand-gold',
  },
  schemaId = 'school-faq-schema',
  className = '',
}) {
  const [openIndex, setOpenIndex] = useState(0)

  const themePalette =
    theme.primary === 'brand-purpleDeep'
      ? {
          heading: 'text-brand-purpleDeep',
          eyebrow: 'text-brand-purpleVibrant',
          accentBg: 'bg-brand-gold',
          openCard: 'border-brand-purpleDeep/25 shadow-md',
          badgeOpen: 'bg-brand-purpleDeep text-white',
          badgeClosed: 'bg-brand-purpleDeep/10 text-brand-purpleDeep',
        }
      : theme.primary === 'brand-masterDeep'
      ? {
          heading: 'text-brand-masterDeep',
          eyebrow: 'text-brand-gold',
          accentBg: 'bg-brand-gold',
          openCard: 'border-brand-masterDeep/25 shadow-md',
          badgeOpen: 'bg-brand-masterDeep text-white',
          badgeClosed: 'bg-brand-masterDeep/10 text-brand-masterDeep',
        }
      : {
          heading: 'text-brand-greenDeep',
          eyebrow: 'text-brand-greenVibrant',
          accentBg: 'bg-brand-gold',
          openCard: 'border-brand-greenDeep/25 shadow-md',
          badgeOpen: 'bg-brand-greenDeep text-white',
          badgeClosed: 'bg-brand-greenDeep/10 text-brand-greenDeep',
        }

  useEffect(() => {
    setOpenIndex(0)
  }, [schemaId])

  useEffect(() => {
    if (!faqs || faqs.length === 0) return

    const scriptId = `jsonld-${schemaId}`
    let scriptEl = document.getElementById(scriptId)
    if (!scriptEl) {
      scriptEl = document.createElement('script')
      scriptEl.id = scriptId
      scriptEl.type = 'application/ld+json'
      document.head.appendChild(scriptEl)
    }

    const faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    }

    scriptEl.textContent = JSON.stringify(faqSchema)

    return () => {
      const existing = document.getElementById(scriptId)
      if (existing) existing.remove()
    }
  }, [faqs, schemaId])

  if (!faqs || faqs.length === 0) return null

  return (
    <section
      aria-labelledby={`${schemaId}-heading`}
      className={`py-12 sm:py-16 bg-transparent relative overflow-hidden font-sans ${className}`}
    >
      <div className="w-[96%] max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 mb-2">
            <HelpCircle className={`w-4 h-4 ${themePalette.eyebrow}`} />
            <span className={`text-xs uppercase tracking-widest font-extrabold ${themePalette.eyebrow}`}>
              {eyebrow}
            </span>
          </div>
          <h2
            id={`${schemaId}-heading`}
            className={`font-serif text-2xl sm:text-3xl md:text-4xl font-bold ${themePalette.heading} leading-tight`}
          >
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-brand-muted font-inter mt-2 leading-relaxed">
              {subtitle}
            </p>
          )}
          <div className={`w-12 h-[2.5px] ${themePalette.accentBg} mt-4`}></div>
        </div>

        {/* Accordion Items */}
        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openIndex === idx
            return (
              <div
                key={idx}
                className={`rounded-2xl border transition-all duration-300 bg-white ${
                  isOpen
                    ? themePalette.openCard
                    : 'border-gray-200/80 shadow-sm hover:border-gray-300'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`${schemaId}-panel-${idx}`}
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  style={{ touchAction: 'manipulation' }}
                  className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 text-left cursor-pointer"
                >
                  <span className="flex items-start gap-3">
                    <span
                      className={`text-xs font-extrabold font-inter px-2.5 py-1 rounded-lg shrink-0 transition-colors ${
                        isOpen
                          ? themePalette.badgeOpen
                          : themePalette.badgeClosed
                      }`}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className={`font-serif text-sm sm:text-base font-bold ${themePalette.heading} leading-snug pt-0.5`}>
                      {item.question}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${themePalette.eyebrow} transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    id={`${schemaId}-panel-${idx}`}
                    className="px-5 sm:px-6 pb-5 pt-2 pl-5 sm:pl-16 text-xs sm:text-sm text-brand-muted font-inter leading-relaxed border-t border-gray-100"
                  >
                    {item.answer.includes('\n') ? (
                      <div className="space-y-1.5">
                        {item.answer.split('\n').map((line, lIdx) =>
                          line.trim().startsWith('- ') ? (
                            <div key={lIdx} className="flex items-start gap-2.5 pl-1">
                              <span className={`w-1.5 h-1.5 rounded-full ${themePalette.accentBg} shrink-0 mt-2`} />
                              <span>{line.trim().slice(2)}</span>
                            </div>
                          ) : (
                            <p key={lIdx}>{line}</p>
                          )
                        )}
                      </div>
                    ) : (
                      item.answer
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
