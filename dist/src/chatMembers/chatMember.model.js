import { boolean, pgTable, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import { chats } from "../chats/chat.model.js";
import { users } from "../user/user.model.js";
export const chatMembers = pgTable('chat_members', {
    id: uuid('id').primaryKey().defaultRandom(),
    chatId: uuid('chat_id')
        .notNull()
        .references(() => chats.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
        .notNull()
        .references(() => users.id, { onDelete: 'cascade' }),
    isAdmin: boolean('is_admin').notNull().default(false),
    joinedAt: timestamp('joined_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
    created: timestamp('created', { withTimezone: true })
        .notNull()
        .defaultNow(),
    updated: timestamp('updated', { withTimezone: true })
        .notNull()
        .defaultNow(),
}, (table) => [unique().on(table.chatId, table.userId)]);
