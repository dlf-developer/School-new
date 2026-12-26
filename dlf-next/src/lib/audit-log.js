import { connectToDatabase } from '@/lib/mongodb'
import AuditLog from '@/models/AuditLog'

const VALID_ACTIONS = new Set(['create', 'update', 'delete', 'reset', 'upload', 'login', 'cleanup'])
const VALID_RESOURCES = new Set([
  'school',
  'section',
  'blog',
  'faq',
  'achievement',
  'disclosure',
  'media',
  'submission',
  'seo',
  'user',
  'auth',
])

/**
 * Non-throwing audit logger for admin mutations.
 * Never pass passwords, JWTs, or raw request bodies into summary.
 */
export async function logAdminAction({
  user,
  action,
  resourceType,
  resourceId = '',
  scope = 'all',
  summary = '',
}) {
  try {
    const safeAction = VALID_ACTIONS.has(action) ? action : 'update'
    const safeResource = VALID_RESOURCES.has(resourceType) ? resourceType : 'section'
    const cleanSummary = String(summary || `${safeAction} ${safeResource} ${resourceId}`)
      .replace(/[\r\n\t]+/g, ' ')
      .trim()
      .slice(0, 500)

    await connectToDatabase()
    await AuditLog.create({
      actorEmail: String(user?.email || 'unknown'),
      actorRole: String(user?.role || 'editor'),
      action: safeAction,
      resourceType: safeResource,
      resourceId: String(resourceId || '').slice(0, 120),
      scope: String(scope || user?.schoolScope || 'all').slice(0, 60),
      summary: cleanSummary,
    })
  } catch (err) {
    console.warn('[audit-log] Failed to write audit entry:', err?.message || err)
  }
}
