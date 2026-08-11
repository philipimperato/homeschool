import { useDb, schema } from '../../utils/db'
import { requireReport } from '../../utils/authz'
import { useAnthropic, extractJson, textFromResponse } from '../../utils/ai'
import { eq } from 'drizzle-orm'

interface SuggestedItem { title: string, detail: string | null }

export default defineEventHandler(async (event) => {
  const body = await readBody<{ reportId?: number, subjectName?: string, provider?: string }>(event)
  if (!body?.reportId || !body.subjectName?.trim()) {
    throw createError({ statusCode: 400, statusMessage: 'reportId and subjectName are required' })
  }
  const { report } = await requireReport(event, body.reportId)
  const db = useDb()
  const [child] = await db.select().from(schema.children)
    .where(eq(schema.children.id, report.childId))

  const anthropic = useAnthropic()
  const stream = anthropic.messages.stream({
    model: 'claude-haiku-4-5',
    max_tokens: 8000,
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }],
    system: `You help a homeschool parent draft quarterly home-instruction report line items (New York State format).
Given a subject, curriculum/publisher, and reporting quarter, produce the line items for that quarter.
Use web search to find the curriculum's actual scope (total pages, lessons, or units) so the four quarters together cover the whole program: Q1 ≈ first quarter of the material, Q4 ends with completion.
Style examples from real reports:
- title: "Arithmetic 1", detail: "p. 135 – Completion of textbook"  (Q4)
- title: "Language 1", detail: "p. 32" (an in-progress quarter would show the page reached)
- title: "The Secret Explorers and the Lost Whales — SJ King", detail: "Completed"
Activity-style items (music, PE) have a descriptive title and null detail.
After any research, respond with ONLY a JSON object: {"items": [{"title": string, "detail": string | null}]} — 1 to 6 items, no other text after the JSON.`,
    messages: [{
      role: 'user',
      content: `Subject: ${body.subjectName}
Curriculum/Publisher: ${body.provider || 'unknown'}
Reporting quarter: ${report.quarter} of school year ${report.schoolYear}
Student: ${child?.name ?? 'a homeschooled child'} (infer grade level from the curriculum name)`
    }]
  })
  const response = await stream.finalMessage()

  const { items } = extractJson<{ items: SuggestedItem[] }>(textFromResponse(response))
  if (!Array.isArray(items)) {
    throw createError({ statusCode: 502, statusMessage: 'AI response missing items array' })
  }
  return {
    items: items
      .filter(i => typeof i?.title === 'string' && i.title.trim())
      .slice(0, 10)
      .map(i => ({ title: i.title.trim(), detail: i.detail?.toString().trim() || null }))
  }
})
