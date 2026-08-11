import { eq, asc } from 'drizzle-orm'
import { useDb, schema } from '../../utils/db'
import { requireAppUser } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const user = await requireAppUser(event)
  const db = useDb()
  return db.select().from(schema.children)
    .where(eq(schema.children.userId, user.id))
    .orderBy(asc(schema.children.name))
})
