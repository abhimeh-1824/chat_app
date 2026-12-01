import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import { users } from './user.model.ts';

export type UserEntity = InferSelectModel<typeof users>;

export type UserInput = InferInsertModel<typeof users>;