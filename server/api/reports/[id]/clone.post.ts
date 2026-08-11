import { eq, asc, inArray } from 'drizzle-orm'
import { useDb, schema } from '../../../utils/db'
import { requireReport, requireChild } from '../../../utils/authz'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const { report } = await requireReport(event, id)
  const body = await readBody<{ childId?: number, schoolYear?: string, quarter?: string }>(event).catch(() => ({} as Record<string, never>))

  const targetChildId = body?.childId ?? report.childId
  if (targetChildId !== report.childId) await requireChild(event, targetChildId)

  const db = useDb()

  const [newReport] = await db.insert(schema.reports).values({
    childId: targetChildId,
    schoolYear: body?.schoolYear ?? report.schoolYear,
    quarter: body?.quarter ?? report.quarter,
    submissionDate: null,
    parentGuardian: report.parentGuardian,
    address: report.address,
    schoolDistrict: report.schoolDistrict,
    totalHours: report.totalHours
  }).returning()

  const subjects = await db.select().from(schema.subjects)
    .where(eq(schema.subjects.reportId, id))
    .orderBy(asc(schema.subjects.sortOrder), asc(schema.subjects.id))

  for (const subject of subjects) {
    const [newSubject] = await db.insert(schema.subjects).values({
      reportId: newReport!.id,
      name: subject.name,
      provider: subject.provider,
      grade: subject.grade,
      sortOrder: subject.sortOrder
    }).returning()

    const items = await db.select().from(schema.subjectItems)
      .where(eq(schema.subjectItems.subjectId, subject.id))
      .orderBy(asc(schema.subjectItems.sortOrder), asc(schema.subjectItems.id))

    if (items.length) {
      await db.insert(schema.subjectItems).values(items.map(i => ({
        subjectId: newSubject!.id,
        title: i.title,
        detail: i.detail,
        sortOrder: i.sortOrder
      })))
    }
  }

  return newReport
})
