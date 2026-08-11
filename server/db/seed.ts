import 'dotenv/config'
import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import { eq } from 'drizzle-orm'
import * as schema from './schema'

const SEED_EMAIL = 'philipimperato@gmail.com'

async function main() {
  const sql = neon(process.env.DATABASE_URL!)
  const db = drizzle(sql, { schema })

  let [user] = await db.select().from(schema.users).where(eq(schema.users.email, SEED_EMAIL))
  if (!user) {
    [user] = await db.insert(schema.users).values({ email: SEED_EMAIL, name: 'Philip Imperato' }).returning()
    console.log('Created user', SEED_EMAIL)
  }

  const existing = await db.select().from(schema.children).where(eq(schema.children.userId, user!.id))
  if (existing.some(c => c.name === 'Jason Imperato')) {
    console.log('Jason Imperato already seeded — nothing to do.')
    return
  }

  const [jason] = await db.insert(schema.children)
    .values({ userId: user!.id, name: 'Jason Imperato' })
    .returning()
  console.log('Created child Jason Imperato')

  const [report] = await db.insert(schema.reports).values({
    childId: jason!.id,
    schoolYear: '2025 – 2026',
    quarter: 'Q4',
    submissionDate: '06/29/2026',
    parentGuardian: 'Victoria Imperato',
    address: '1158 Walnut Ave, Bohemia, NY 11716',
    schoolDistrict: 'Connetquot Central School District',
    totalHours: '225+'
  }).returning()
  console.log('Created Q4 report')

  const subjects: Array<{
    name: string, provider: string | null, grade: string,
    items: Array<{ title: string, detail?: string }>
  }> = [
    {
      name: 'Reading', provider: 'Abeka Readers', grade: 'A+',
      items: [
        { title: 'The Secret Explorers and the Lost Whales — SJ King', detail: 'Completed' },
        { title: 'The Dead Sea Squirrels, Book One: Squirreled Away — Mike Nawrocki', detail: 'Completed' }
      ]
    },
    {
      name: 'Language & Writing', provider: 'Abeka', grade: 'A+',
      items: [{ title: 'Language 1', detail: 'p. 127 – Completion of textbook' }]
    },
    {
      name: 'Spelling', provider: 'Abeka', grade: 'A+',
      items: [{ title: 'Spelling & Poetry 1', detail: 'p. 23 – Completion of textbook' }]
    },
    {
      name: 'Handwriting', provider: 'Abeka', grade: 'A+',
      items: [{ title: 'Seatwork Writing Tablet', detail: 'p. 120 – Completion of textbook' }]
    },
    {
      name: 'Math', provider: 'Abeka', grade: 'A+',
      items: [{ title: 'Arithmetic 1', detail: 'p. 135 – Completion of textbook' }]
    },
    {
      name: 'Science', provider: 'Master Books', grade: 'A+',
      items: [
        { title: 'Life for Beginners — Human Body for Beginners', detail: 'Unit 6 – Completion of textbook' },
        { title: 'Co-op Science' },
        { title: 'Learned about DNA with a bead pattern craft' },
        { title: 'Learned about the phases of the moon' },
        { title: 'Completed crafts learning about cells' }
      ]
    },
    {
      name: 'Health', provider: 'Abeka', grade: 'S',
      items: [{ title: 'Health, Safety & Manners 1', detail: 'Section 3 – Completion of textbook' }]
    },
    {
      name: 'History / Geography', provider: 'Christian Liberty Press', grade: 'A+',
      items: [
        { title: 'History for Little Pilgrims', detail: 'Chapter 15 – Completion of textbook' },
        { title: 'My America and My World 1', detail: 'p. 71 – Completion of textbook' }
      ]
    },
    {
      name: 'Music', provider: 'Simply Piano', grade: 'S',
      items: [
        { title: 'Jason continues to learn and play piano using Simply Piano: Learn Piano Fast (iPad)' },
        { title: 'Sang in a play at Co-op' },
        { title: 'Jason loves music and is always trying new instruments or learning new songs on the piano' }
      ]
    },
    {
      name: 'Physical Education', provider: null, grade: 'S',
      items: [
        { title: 'Completed first season of baseball' },
        { title: 'Meets with friends at the park 2–3 times per week' },
        { title: 'Attends a Co-op with one hour of gym' },
        { title: 'Loves to ride his bike' },
        { title: 'Plays basketball' },
        { title: 'Plays soccer' },
        { title: 'Plays kickball' }
      ]
    }
  ]

  for (const [idx, s] of subjects.entries()) {
    const [subject] = await db.insert(schema.subjects).values({
      reportId: report!.id,
      name: s.name,
      provider: s.provider,
      grade: s.grade,
      sortOrder: idx
    }).returning()

    await db.insert(schema.subjectItems).values(s.items.map((i, iIdx) => ({
      subjectId: subject!.id,
      title: i.title,
      detail: i.detail ?? null,
      sortOrder: iIdx
    })))
  }

  console.log(`Seeded ${subjects.length} subjects. Done.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
