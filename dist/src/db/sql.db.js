import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { Env } from '#src/common/constants/env.constants.ts';
let pool;
let database;
function getPool() {
    if (!Env.DATABASE_URL) {
        throw new Error('Database is unavailable because DATABASE_URL is missing');
    }
    pool ??= new Pool({ connectionString: Env.DATABASE_URL });
    return pool;
}
function getDatabase() {
    database ??= drizzle({ client: getPool() });
    return database;
}
async function checkConnection() {
    await getPool().query('SELECT 1');
}
export default {
    getDatabase,
    checkConnection,
};
