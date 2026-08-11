import { useDb, schema } from '../../utils/db'
import { requireSubject } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ subjectId?: number, title?: string, detail?: string, sortOrder?: number }>(event)
  if (!body?.subjectId || !body.title?.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'subjectId and title are required' })
  }
  await requireSubject(event, body.subjectId)

  const db = useDb()
  const [item] = await db.insert(schema.subjectItems).values({
    subjectId: body.subjectId,
    title: body.title.trim(),
    detail: body.detail ?? null,
    sortOrder: body.sortOrder ?? 0
  }).returning()
  return item
})
