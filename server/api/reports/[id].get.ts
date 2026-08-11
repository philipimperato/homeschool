import { eq, asc } from 'drizzle-orm'
import { useDb, schema } from '../../utils/db'
import { requireReport } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const { report } = await requireReport(event, id)
  const db = useDb()

  const [child] = await db.select().from(schema.children)
    .where(eq(schema.children.id, report.childId))

  const subjects = await db.select().from(schema.subjects)
    .where(eq(schema.subjects.reportId, id))
    .orderBy(asc(schema.subjects.sortOrder), asc(schema.subjects.id))

  const subjectIds = subjects.map(s => s.id)
  const items = subjectIds.length
    ? await db.query.subjectItems.findMany({
        where: (t, { inArray }) => inArray(t.subjectId, subjectIds),
        orderBy: (t, { asc }) => [asc(t.sortOrder), asc(t.id)]
      })
    : []

  return {
    ...report,
    child,
    subjects: subjects.map(s => ({
      ...s,
      items: items.filter(i => i.subjectId === s.id)
    }))
  }
})
