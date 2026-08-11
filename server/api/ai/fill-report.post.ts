import { eq, asc, inArray } from 'drizzle-orm'
import { useDb, schema } from '../../utils/db'
import { requireReport } from '../../utils/authz'
import { useAnthropic, extractJson, textFromResponse } from '../../utils/ai'

interface ItemUpdate { id: number, detail: string | null }

export default defineEventHandler(async (event) => {
  const body = await readBody<{ reportId?: number }>(event)
  if (!body?.reportId) throw createError({ statusCode: 400, statusMessage: 'reportId is required' })
  const { report } = await requireReport(event, body.reportId)

  const db = useDb()
  const subjects = await db.select().from(schema.subjects)
    .where(eq(schema.subjects.reportId, report.id))
    .orderBy(asc(schema.subjects.sortOrder))
  if (!subjects.length) throw createError({ statusCode: 400, statusMessage: 'Report has no subjects' })

  const subjectIds = subjects.map(s => s.id)
  const items = await db.select().from(schema.subjectItems)
    .where(inArray(schema.subjectItems.subjectId, subjectIds))
    .orderBy(asc(schema.subjectItems.sortOrder))

  const courseOfStudy = subjects.map(s => ({
    subject: s.name,
    provider: s.provider,
    items: items.filter(i => i.subjectId === s.id).map(i => ({ id: i.id, title: i.title, detail: i.detail }))
  }))

  const anthropic = useAnthropic()
  const stream = anthropic.messages.stream({
    model: 'claude-haiku-4-5',
    max_tokens: 16000,
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }],
    system: `You update quarterly home-instruction report line items (New York State format).
You receive a full course of study (usually cloned from a previous quarter) and the new reporting quarter.
For each item, produce an updated "detail" describing progress appropriate to that quarter, so the four quarters together cover each curriculum: e.g. a textbook that ends at p. 135 in Q4 would show roughly "p. 34" in Q1, "p. 68" in Q2, "p. 101" in Q3, "p. 135 – Completion of textbook" in Q4.
Use web search when needed to find a curriculum's actual total pages/lessons/units. Keep the existing wording style ("p. N", "Chapter N", "Unit N", "Completed", "Section N – Completion of textbook").
Activity-style items (sports, music practice, co-op activities) keep detail null — do not invent page numbers for them.
Respond with ONLY a JSON object: {"updates": [{"id": number, "detail": string | null}]} — one entry per item id you were given, no other text after the JSON.`,
    messages: [{
      role: 'user',
      content: `Reporting quarter: ${report.quarter} of school year ${report.schoolYear}
Course of study (JSON): ${JSON.stringify(courseOfStudy)}`
    }]
  })
  const response = await stream.finalMessage()

  const { updates } = extractJson<{ updates: ItemUpdate[] }>(textFromResponse(response))
  if (!Array.isArray(updates)) {
    throw createError({ statusCode: 502, statusMessage: 'AI response missing updates array' })
  }

  const validIds = new Set(items.map(i => i.id))
  let applied = 0
  for (const u of updates) {
    if (!validIds.has(u?.id)) continue
    await db.update(schema.subjectItems)
      .set({ detail: typeof u.detail === 'string' ? u.detail : null })
      .where(eq(schema.subjectItems.id, u.id))
    applied++
  }
  return { applied }
})
