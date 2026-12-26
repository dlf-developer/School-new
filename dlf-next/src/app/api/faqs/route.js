import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import Faq from '@/models/Faq'
import { logAdminAction } from '@/lib/audit-log'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const scope = searchParams.get('scope')
    const category = searchParams.get('category')
    const includeInactive = searchParams.get('includeInactive') === 'true'

    await connectToDatabase()

    const query = {}
    if (scope && scope !== 'all') query.scope = scope
    if (category && category !== 'all') query.category = category
    if (!includeInactive) query.isActive = true

    const faqs = await Faq.find(query).sort({ order: 1, createdAt: 1 }).lean()

    return NextResponse.json({
      success: true,
      faqs: faqs.map((f) => ({
        id: f.faqId,
        scope: f.scope,
        category: f.category,
        question: f.question,
        answer: f.answer,
        order: f.order,
        isActive: f.isActive,
      })),
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to fetch FAQs.' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const body = await request.json()
    const scope = body?.scope || 'dlf-sahibabad'

    const { user, errorResponse } = await requireAdminUser({ requiredScope: scope })
    if (errorResponse) return errorResponse

    const question = typeof body?.question === 'string' ? body.question.trim() : ''
    const answer = typeof body?.answer === 'string' ? body.answer.trim() : ''

    if (!question || !answer) {
      return NextResponse.json({ error: 'Question and answer are required.' }, { status: 400 })
    }

    await connectToDatabase()
    const faqId = `faq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const count = await Faq.countDocuments({ scope })

    const created = await Faq.create({
      faqId,
      scope,
      category: body?.category || 'general',
      question,
      answer,
      order: typeof body?.order === 'number' ? body.order : count,
      isActive: body?.isActive !== false,
      updatedBy: user.email || 'admin',
    })

    try {
      revalidatePath(`/school/${scope}/curriculum`)
      revalidatePath(`/school/${scope}/curriculum/[pathway]`, 'page')
    } catch {
      // ignore
    }

    await logAdminAction({
      user,
      action: 'create',
      resourceType: 'faq',
      resourceId: created.faqId,
      scope,
      summary: `Created FAQ (${created.category}): "${created.question.slice(0, 80)}"`,
    })

    return NextResponse.json(
      {
        success: true,
        faq: {
          id: created.faqId,
          scope: created.scope,
          category: created.category,
          question: created.question,
          answer: created.answer,
          order: created.order,
          isActive: created.isActive,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to create FAQ.' }, { status: 500 })
  }
}
