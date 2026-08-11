import { eq } from 'drizzle-orm'
import { useDb, schema } from '../../utils/db'
import { requireSubject } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  await requireSubject(event, id)
  const body = await readBody<Record<string, unknown>>(event)

  const allowed = ['name', 'provider', 'grade', 'sortOrder'] as const
  const patch: Record<string, unknown> = {}
  for (const key of allowed) {
    if (key in body) patch[key] = body[key]
  }
  if (!Object.keys(patch).length) {
    throw createError({ statusCode: 400, statusMessage: 'No valid fields to update' })
  }

  const db = useDb()
  const [subject] = await db.update(schema.subjects)
    .set(patch)
    .where(eq(schema.subjects.id, id))
    .returning()
  return subject
})
