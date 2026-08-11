import { eq } from 'drizzle-orm'
import { useDb, schema } from '../../utils/db'
import { requireItem } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  await requireItem(event, id)
  const db = useDb()
  await db.delete(schema.subjectItems).where(eq(schema.subjectItems.id, id))
  return { ok: true }
})
