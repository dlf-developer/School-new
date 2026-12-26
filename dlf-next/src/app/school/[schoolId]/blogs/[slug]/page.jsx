import React from 'react'
import SchoolBlogDetail from '@/components/school/blogs/SchoolBlogDetail'
import { getBlogBySlug } from '@/data/schools/blogsData'
import { connectToDatabase } from '@/lib/mongodb'
import BlogPost from '@/models/BlogPost'

async function resolveBlogMeta(schoolId, slug) {
  try {
    await connectToDatabase()
    const doc = await BlogPost.findOne({ schoolId, slug })
      .select('title excerpt image metaTitle metaDescription metaKeywords status')
      .lean()
    if (doc) return doc
  } catch {
    // Graceful fallback to static JSON if MongoDB is unavailable during build/SSR
  }
  return getBlogBySlug(schoolId, slug)
}

export async function generateMetadata({ params }) {
  const { schoolId, slug } = await params
  const blog = await resolveBlogMeta(schoolId, slug)
  const origin =
    schoolId === 'dlf-greater-noida'
      ? 'https://www.dlws.edu.in'
      : 'https://www.dlps.co.in'
  const canonical = `${origin}/blogs/${slug}`
  const fallbackTitle =
    schoolId === 'dlf-greater-noida'
      ? 'Blogs and Insights | DLF World School | Greater Noida'
      : 'Blogs and Insights | DLF Public School Sahibabad'

  if (!blog) {
    return {
      title: fallbackTitle,
      alternates: { canonical },
    }
  }

  const title = blog.metaTitle || blog.title || fallbackTitle
  const description = blog.metaDescription || blog.excerpt || ''
  const ogImage = blog.image
    ? /^https?:\/\//i.test(blog.image)
      ? blog.image
      : `${origin}${blog.image.startsWith('/') ? '' : '/'}${blog.image}`
    : undefined

  return {
    title,
    description,
    keywords: blog.metaKeywords || '',
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      ...(ogImage ? { images: [{ url: ogImage, alt: title }] } : {}),
    },
  }
}

export default function SchoolBlogDetailPage() {
  return <SchoolBlogDetail />
}
