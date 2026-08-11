import { useDb, schema } from '../../utils/db'
import { requireAppUser } from '../../utils/authz'

export default defineEventHandler(async (event) => {
  const user = await requireAppUser(event)
  const body = await readBody<{ name?: string }>(event)
  const name = body?.name?.trim()
  if (!name) throw createError({ statusCode: 400, statusMessage: 'Name is required' })

  const db = useDb()
  const [child] = await db.insert(schema.children)
    .values({ userId: user.id, name })
    .returning()
  return child
})
