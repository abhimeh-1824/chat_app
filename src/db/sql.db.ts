import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import logger from 'jet-logger';
import { Pool } from 'pg';

import { Env } from '../common/constants/env.constants.ts';

type Database = NodePgDatabase;

let pool: Pool | undefined;
let database: Database | undefined;

logger.info(`Database host configured: ${JSON.stringify(Env)}`,
);

function getPool(): Pool {
  if (!Env.DATABASE_URL) {
    throw new Error('Database is unavailable because DATABASE_URL is missing');
  }

  logger.info(
    `Database host configured: ${new URL(Env.DATABASE_URL).hostname}`,
  );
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
