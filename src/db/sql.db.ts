import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { Env } from '#src/common/constants/env.constants.ts';

type Database = NodePgDatabase;

let pool: Pool | undefined;
let database: Database | undefined;

function getPool(): Pool {
  if (!Env.DATABASE_URL) {
    throw new Error('Database is unavailable because DATABASE_URL is missing');
  }

  pool ??= new Pool({ connectionString: Env.DATABASE_URL });
  return pool;
}

function getDatabase(): Database {
  database ??= drizzle({ client: getPool() });
  return database;
}

async function checkConnection(): Promise<void> {
  await getPool().query('SELECT 1');
}

export default {
  getDatabase,
  checkConnection,
} as const;
