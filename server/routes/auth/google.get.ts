import { eq } from 'drizzle-orm'
import { useDb, schema } from '../../utils/db'

export default defineOAuthGoogleEventHandler({
  async onSuccess(event, { user: googleUser }) {
    const db = useDb()

    let [user] = await db.select().from(schema.users)
      .where(eq(schema.users.email, googleUser.email))

    if (!user) {
      [user] = await db.insert(schema.users).values({
        email: googleUser.email,
        name: googleUser.name,
        avatarUrl: googleUser.picture
      }).returning()
    }

    await setUserSession(event, {
      user: {
        id: user!.id,
        email: user!.email,
        name: user!.name,
        avatarUrl: user!.avatarUrl
      }
    })

    return sendRedirect(event, '/')
  },
  onError(event, error) {
    console.error('Google OAuth error:', error)
    return sendRedirect(event, '/login?error=oauth')
  }
})
