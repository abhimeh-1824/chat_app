import { eq } from 'drizzle-orm';
import Database from '#src/db/sql.db.ts';
import { users } from './user.model.ts';
class UserQuery {
    async create(data) {
        const [user] = await Database.getDatabase()
            .insert(users)
            .values(data)
            .returning();
        return user;
    }
    async getByEmail(email) {
        const [user] = await Database.getDatabase()
            .select()
            .from(users)
            .where(eq(users.email, email))
            .limit(1);
        return user ?? null;
    }
    async getById(id) {
        const [user] = await Database.getDatabase()
            .select()
            .from(users)
            .where(eq(users.id, id))
            .limit(1);
        return user ?? null;
    }
    async getAll() {
        return Database.getDatabase()
            .select({
            id: users.id,
            name: users.name,
            email: users.email,
            created: users.created,
            updated: users.updated,
        })
            .from(users);
    }
    async update(id, data) {
        const [updated] = await Database.getDatabase()
            .update(users)
            .set({
            ...data,
            updated: new Date(),
        })
            .where(eq(users.id, id))
            .returning();
        return updated ?? null;
    }
    async delete(id) {
        const [deleted] = await Database.getDatabase()
            .delete(users)
            .where(eq(users.id, id))
            .returning();
        return deleted ?? null;
    }
}
export default new UserQuery();
