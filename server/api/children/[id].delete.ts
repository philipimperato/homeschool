import { eq } from 'drizzle-orm'
import { useDb, schema } from '../../utils/db'
import { requireChild } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  await requireChild(event, id)
  const db = useDb()
  await db.delete(schema.children).where(eq(schema.children.id, id))
  return { ok: true }
})
