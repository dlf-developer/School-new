import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useSiteData } from '../hooks/useSiteData'
import {
  newsCategories as defaultCategories,
  newsArticles as defaultArticles,
} from '../data/schools/dlps/newsData'
import NewsUnderProgress from './school/news/NewsUnderProgress'
import NewsHero from './school/news/NewsHero'
import NewsCardGrid from './school/news/NewsCardGrid'
import NewsArticleModal from './school/news/NewsArticleModal'

export default function SchoolNews() {
  const { schoolId } = useParams()
  const { schools } = useSiteData()
  const activeBranch = schoolId && schools[schoolId] ? schoolId : 'dlf-sahibabad'
  const currentSchool = schools[activeBranch]
  const branchNews = currentSchool?.branchNews || {}

  const [activeCategory, setActiveCategory] = useState('all')
  const [selectedArticle, setSelectedArticle] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Driven by admin toggle in News & Press Room (defaults to false)
  const SHOW_FULL_CONTENT = Boolean(branchNews.showFullContent)

  if (!SHOW_FULL_CONTENT) {
    return <NewsUnderProgress />
  }

  const newsCategories =
    Array.isArray(branchNews.categories) && branchNews.categories.length > 0
      ? branchNews.categories
      : defaultCategories
  const newsArticles =
    Array.isArray(branchNews.articles) && branchNews.articles.length > 0
      ? branchNews.articles
      : defaultArticles

  const filteredArticles = newsArticles.filter((item) => {
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory
    const matchesSearch =
      String(item.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.source || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(item.excerpt || '').toLowerCase().includes(searchQuery.toLowerCase())
    return matchesCategory && matchesSearch
  })

  return (
    <div className="pt-24 sm:pt-28 pb-20 min-h-screen text-brand-charcoal selection:bg-brand-gold/30">
      <div className="w-[96%] max-w-[1600px] mx-auto px-4 md:px-12 space-y-12">
        {/* Hero Section & Stats */}
        <NewsHero stats={branchNews.stats} />

        {/* Categories, Search, and Card Grid */}
        <NewsCardGrid
          categories={newsCategories}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          articles={filteredArticles}
          onSelectArticle={setSelectedArticle}
        />
      </div>

      {/* Article Detail Modal */}
      <NewsArticleModal article={selectedArticle} onClose={() => setSelectedArticle(null)} />
    </div>
  )
}
