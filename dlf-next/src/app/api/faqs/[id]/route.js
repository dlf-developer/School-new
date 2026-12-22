import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import Faq from '@/models/Faq'

export async function PUT(request, { params }) {
  try {
    const { id } = await params
    await connectToDatabase()

    const existing = await Faq.findOne({ faqId: id })
    if (!existing) {
      return NextResponse.json({ error: 'FAQ not found.' }, { status: 404 })
    }

    const { user, errorResponse } = await requireAdminUser({ requiredScope: existing.scope })
    if (errorResponse) return errorResponse

    const body = await request.json()
    if (typeof body?.question === 'string') existing.question = body.question.trim()
    if (typeof body?.answer === 'string') existing.answer = body.answer.trim()
    if (typeof body?.category === 'string') existing.category = body.category
    if (typeof body?.order === 'number') existing.order = body.order
    if (typeof body?.isActive === 'boolean') existing.isActive = body.isActive
    existing.updatedBy = user.email || 'admin'

    await existing.save()

    try {
      revalidatePath(`/school/${existing.scope}/curriculum/[pathway]`, 'page')
    } catch {
      // ignore
    }

    return NextResponse.json({
      success: true,
      faq: {
        id: existing.faqId,
        scope: existing.scope,
        category: existing.category,
        question: existing.question,
        answer: existing.answer,
        order: existing.order,
        isActive: existing.isActive,
      },
    })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to update FAQ.' }, { status: 500 })
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params
    await connectToDatabase()

    const existing = await Faq.findOne({ faqId: id })
    if (!existing) {
      return NextResponse.json({ error: 'FAQ not found.' }, { status: 404 })
    }

    const { errorResponse } = await requireAdminUser({ requiredScope: existing.scope })
    if (errorResponse) return errorResponse

    await Faq.deleteOne({ _id: existing._id })

    return NextResponse.json({ success: true, deletedId: id })
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Failed to delete FAQ.' }, { status: 500 })
  }
}
