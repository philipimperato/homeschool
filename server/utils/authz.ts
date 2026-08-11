import type { H3Event } from 'h3'
import { and, eq } from 'drizzle-orm'
import { useDb, schema } from './db'

export async function requireAppUser(event: H3Event) {
  const session = await requireUserSession(event)
  return session.user as { id: number, email: string, name: string | null, avatarUrl: string | null }
}

/** Throws 404 unless the child belongs to the user. */
export async function requireChild(event: H3Event, childId: number) {
  const user = await requireAppUser(event)
  const db = useDb()
  const [child] = await db.select().from(schema.children)
    .where(and(eq(schema.children.id, childId), eq(schema.children.userId, user.id)))
  if (!child) throw createError({ statusCode: 404, statusMessage: 'Child not found' })
  return { user, child }
}

/** Throws 404 unless the report belongs to one of the user's children. */
export async function requireReport(event: H3Event, reportId: number) {
  const user = await requireAppUser(event)
  const db = useDb()
  const [row] = await db.select({ report: schema.reports })
    .from(schema.reports)
    .innerJoin(schema.children, eq(schema.reports.childId, schema.children.id))
    .where(and(eq(schema.reports.id, reportId), eq(schema.children.userId, user.id)))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Report not found' })
  return { user, report: row.report }
}

/** Throws 404 unless the subject belongs to one of the user's reports. */
export async function requireSubject(event: H3Event, subjectId: number) {
  const user = await requireAppUser(event)
  const db = useDb()
  const [row] = await db.select({ subject: schema.subjects })
    .from(schema.subjects)
    .innerJoin(schema.reports, eq(schema.subjects.reportId, schema.reports.id))
    .innerJoin(schema.children, eq(schema.reports.childId, schema.children.id))
    .where(and(eq(schema.subjects.id, subjectId), eq(schema.children.userId, user.id)))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Subject not found' })
  return { user, subject: row.subject }
}

/** Throws 404 unless the item belongs to one of the user's subjects. */
export async function requireItem(event: H3Event, itemId: number) {
  const user = await requireAppUser(event)
  const db = useDb()
  const [row] = await db.select({ item: schema.subjectItems })
    .from(schema.subjectItems)
    .innerJoin(schema.subjects, eq(schema.subjectItems.subjectId, schema.subjects.id))
    .innerJoin(schema.reports, eq(schema.subjects.reportId, schema.reports.id))
    .innerJoin(schema.children, eq(schema.reports.childId, schema.children.id))
    .where(and(eq(schema.subjectItems.id, itemId), eq(schema.children.userId, user.id)))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'Item not found' })
  return { user, item: row.item }
}
