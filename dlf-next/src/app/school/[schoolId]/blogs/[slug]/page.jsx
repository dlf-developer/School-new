import React from 'react'
import SchoolBlogDetail from '@/components/school/blogs/SchoolBlogDetail'
import { getBlogBySlug } from '@/data/schools/blogsData'

export async function generateMetadata({ params }) {
  const { schoolId, slug } = await params
  const blog = getBlogBySlug(schoolId, slug)
  const fallbackTitle =
    schoolId === 'dlf-greater-noida'
      ? 'Blogs and Insights | DLF World School | Greater Noida'
      : 'Blogs and Insights | DLF Public School Sahibabad'
  if (!blog) {
    return { title: fallbackTitle }
  }
  return {
    title: blog.metaTitle || blog.title || fallbackTitle,
    description: blog.metaDescription || blog.excerpt || '',
    keywords: blog.metaKeywords || '',
    openGraph: {
      title: blog.metaTitle || blog.title || fallbackTitle,
      description: blog.metaDescription || blog.excerpt || '',
    },
  }
}

export default function SchoolBlogDetailPage() {
  return <SchoolBlogDetail />
}

