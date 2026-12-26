import { seoFileResponse } from '@/seo'

export const dynamic = 'force-dynamic'

export function GET(request) {
  return seoFileResponse(request, 'sitemap', 'application/xml; charset=utf-8')
}
