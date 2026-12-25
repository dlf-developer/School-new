import { seoFileResponse } from '@/seo'

export const dynamic = 'force-dynamic'

export function GET(request) {
  return seoFileResponse(request, 'robots', 'text/plain; charset=utf-8')
}
