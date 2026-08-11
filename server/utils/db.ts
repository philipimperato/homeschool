import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from '../db/schema'

let _db: ReturnType<typeof createDb> | null = null

function createDb() {
  const sql = neon(process.env.DATABASE_URL!)
  return drizzle(sql, { schema })
}

export function useDb() {
  if (!_db) _db = createDb()
  return _db
}

export { schema }
