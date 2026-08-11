import { useDb, schema } from '../../utils/db'
import { requireReport } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ reportId?: number, name?: string, provider?: string, grade?: string, sortOrder?: number }>(event)
  if (!body?.reportId || !body.name?.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'reportId and name are required' })
  }
  await requireReport(event, body.reportId)

  const db = useDb()
  const [subject] = await db.insert(schema.subjects).values({
    reportId: body.reportId,
    name: body.name.trim(),
    provider: body.provider ?? null,
    grade: body.grade ?? null,
    sortOrder: body.sortOrder ?? 0
  }).returning()
  return subject
})
