import {
  index,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'chat_users',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    name: text('name').notNull(),

    email: text('email').notNull().unique(),

    passwordHash: text('password_hash').notNull(),

    created: timestamp('created', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    updated: timestamp('updated', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('chat_users_email_idx').on(table.email),
  ],
);