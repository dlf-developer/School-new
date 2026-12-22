import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { connectToDatabase } from '@/lib/mongodb'
import { requireAdminUser } from '@/lib/auth'
import { replaceUrlReferencesInDb } from '@/lib/media-storage'

export async function POST(request) {
  const { errorResponse } = await requireAdminUser()
  if (errorResponse) return errorResponse

  try {
    const body = await request.json()
    const oldUrl = typeof body?.oldUrl === 'string' ? body.oldUrl.trim() : ''
    const newUrl = typeof body?.newUrl === 'string' ? body.newUrl.trim() : ''

    if (!oldUrl || !newUrl) {
      return NextResponse.json(
        { error: 'Both oldUrl and newUrl are required.' },
        { status: 400 }
      )
    }

    await connectToDatabase()
    const result = await replaceUrlReferencesInDb(oldUrl, newUrl)

    try {
      revalidatePath('/')
      revalidatePath('/[...slug]', 'page')
      revalidatePath('/school/[schoolId]', 'page')
      revalidatePath('/school/[schoolId]/[...slug]', 'page')
    } catch {
      // ignore
    }

    return NextResponse.json({
      success: true,
      oldUrl,
      newUrl,
      ...result,
    })
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Failed to swap image URL references.' },
      { status: 500 }
    )
  }
}
