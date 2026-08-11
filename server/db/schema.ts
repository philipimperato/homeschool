import { pgTable, serial, text, integer, timestamp } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name'),
  avatarUrl: text('avatar_url'),
  createdAt: timestamp('created_at').defaultNow().notNull()
})

export const children = pgTable('children', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull()
})

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  childId: integer('child_id').notNull().references(() => children.id, { onDelete: 'cascade' }),
  schoolYear: text('school_year').notNull(),
  quarter: text('quarter').notNull(),
  submissionDate: text('submission_date'),
  parentGuardian: text('parent_guardian'),
  address: text('address'),
  schoolDistrict: text('school_district'),
  totalHours: text('total_hours'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

export const subjects = pgTable('subjects', {
  id: serial('id').primaryKey(),
  reportId: integer('report_id').notNull().references(() => reports.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  provider: text('provider'),
  grade: text('grade'),
  sortOrder: integer('sort_order').notNull().default(0)
})

export const subjectItems = pgTable('subject_items', {
  id: serial('id').primaryKey(),
  subjectId: integer('subject_id').notNull().references(() => subjects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  detail: text('detail'),
  sortOrder: integer('sort_order').notNull().default(0)
})

export const usersRelations = relations(users, ({ many }) => ({
  children: many(children)
}))

export const childrenRelations = relations(children, ({ one, many }) => ({
  user: one(users, { fields: [children.userId], references: [users.id] }),
  reports: many(reports)
}))

export const reportsRelations = relations(reports, ({ one, many }) => ({
  child: one(children, { fields: [reports.childId], references: [children.id] }),
  subjects: many(subjects)
}))

export const subjectsRelations = relations(subjects, ({ one, many }) => ({
  report: one(reports, { fields: [subjects.reportId], references: [reports.id] }),
  items: many(subjectItems)
}))

export const subjectItemsRelations = relations(subjectItems, ({ one }) => ({
  subject: one(subjects, { fields: [subjectItems.subjectId], references: [subjects.id] })
}))
