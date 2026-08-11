import { eq } from 'drizzle-orm'
import { useDb, schema } from '../../utils/db'
import { requireReport } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  await requireReport(event, id)
  const body = await readBody<Record<string, unknown>>(event)

  const allowed = ['schoolYear', 'quarter', 'submissionDate', 'parentGuardian', 'address', 'schoolDistrict', 'totalHours'] as const
  const patch: Record<string, unknown> = {}
  for (const key of allowed) {
    if (key in body) patch[key] = body[key]
  }
  if (!Object.keys(patch).length) {
    throw createError({ statusCode: 400, statusMessage: 'No valid fields to update' })
  }
  patch.updatedAt = new Date()

  const db = useDb()
  const [report] = await db.update(schema.reports)
    .set(patch)
    .where(eq(schema.reports.id, id))
    .returning()
  return report
})
