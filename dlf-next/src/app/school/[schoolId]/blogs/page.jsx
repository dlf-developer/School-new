import React from 'react'
import SchoolBlogListing from '@/components/school/blogs/SchoolBlogListing'

export async function generateMetadata({ params }) {
  const { schoolId } = await params
  if (schoolId === 'dlf-greater-noida') {
    return {
      title: 'Blogs and Insights | DLF World School | Greater Noida',
      description:
        'Read parenting, admissions and school life insights from DLF World School, Greater Noida on learning, growth and student success.',
      keywords:
        'dlf world school blog, school blog, parenting tips, admission guidance, education insights, greater noida school',
    }
  }
  return {
    title: 'Blogs and Insights | DLF Public School Sahibabad',
    description:
      'Read parenting, admissions and school life insights on the DLF Public School blog, a trusted destination for quality educational content.',
    keywords:
      'dlf public school blog, school blog, parenting tips, admission guidance, education insights, ghaziabad school',
  }
}

export default function SchoolBlogsPage() {
  return <SchoolBlogListing />
}

