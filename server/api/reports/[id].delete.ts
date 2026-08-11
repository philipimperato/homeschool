import { eq } from 'drizzle-orm'
import { useDb, schema } from '../../utils/db'
import { requireReport } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  await requireReport(event, id)
  const db = useDb()
  await db.delete(schema.reports).where(eq(schema.reports.id, id))
  return { ok: true }
})
