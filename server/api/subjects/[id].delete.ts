import { eq } from 'drizzle-orm'
import { useDb, schema } from '../../utils/db'
import { requireSubject } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  await requireSubject(event, id)
  const db = useDb()
  await db.delete(schema.subjects).where(eq(schema.subjects.id, id))
  return { ok: true }
})
