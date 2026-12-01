import { sql } from 'drizzle-orm';
import { check, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export type ChatType = 'direct' | 'group';

export const chats = pgTable(
  'chats',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    type: text('type').$type<ChatType>().notNull().default('direct'),

    name: text('name'),

    created: timestamp('created', { withTimezone: true })
      .notNull()
      .defaultNow(),

    updated: timestamp('updated', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check('chats_type_check', sql`${table.type} IN ('direct', 'group')`),
    check(
      'chats_group_name_check',
      sql`${table.type} = 'direct' OR (${table.name} IS NOT NULL AND length(trim(${table.name})) > 0)`,
    ),
  ],
);
