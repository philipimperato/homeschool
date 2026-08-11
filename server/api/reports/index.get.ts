import { eq, desc } from 'drizzle-orm'
import { useDb, schema } from '../../utils/db'
import { requireAppUser } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const user = await requireAppUser(event)
  const db = useDb()
  const rows = await db.select({
    id: schema.reports.id,
    childId: schema.reports.childId,
    childName: schema.children.name,
    schoolYear: schema.reports.schoolYear,
    quarter: schema.reports.quarter,
    submissionDate: schema.reports.submissionDate,
    updatedAt: schema.reports.updatedAt
  })
    .from(schema.reports)
    .innerJoin(schema.children, eq(schema.reports.childId, schema.children.id))
    .where(eq(schema.children.userId, user.id))
    .orderBy(desc(schema.reports.updatedAt))
  return rows
})
