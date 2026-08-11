import { useDb, schema } from '../../utils/db'
import { requireChild } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const body = await readBody<{
    childId?: number
    schoolYear?: string
    quarter?: string
    submissionDate?: string
    parentGuardian?: string
    address?: string
    schoolDistrict?: string
    totalHours?: string
  }>(event)

  if (!body?.childId || !body.schoolYear || !body.quarter) {
    throw createError({ statusCode: 400, statusMessage: 'childId, schoolYear and quarter are required' })
  }
  await requireChild(event, body.childId)

  const db = useDb()
  const [report] = await db.insert(schema.reports).values({
    childId: body.childId,
    schoolYear: body.schoolYear,
    quarter: body.quarter,
    submissionDate: body.submissionDate ?? null,
    parentGuardian: body.parentGuardian ?? null,
    address: body.address ?? null,
    schoolDistrict: body.schoolDistrict ?? null,
    totalHours: body.totalHours ?? null
  }).returning()
  return report
})
