/* eslint-disable no-process-env */
import dotenv from 'dotenv';
import logger from 'jet-logger';
import { z } from 'zod';

// ========================================================================= //
//                                 CONSTANTS                                 //
// ========================================================================= //

// NOTE: These need to match the names of your ".env" files
export const NodeEnvs = {
  DEVELOPMENT: 'development',
  PRODUCTION: 'production',
} as const;
export type NodeEnvs = z.infer<typeof NodeEnvsEnum>;

const nodeEnv = process.env.NODE_ENV?.toLowerCase();
const envPath =
  nodeEnv === NodeEnvs.PRODUCTION
    ? 'config/.env.production'
    : 'config/.env.development';

dotenv.config();

export const Env = {
  NODE_ENV: nodeEnv ?? NodeEnvs.DEVELOPMENT,
  PORT: Number(process.env.PORT) || 3000,
  DATABASE_URL: process.env.DATABASE_URL,
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY,
  JWT_SECRET: process.env.JWT_SECRET,
} as const;


logger.info(`Environment variables loaded from: ${envPath}`);
logger.info(`Environment variables: ${JSON.stringify(Env, null, 2)}`);
// ========================================================================= //
//                                   EXEC                                    //
// ========================================================================= //

const NodeEnvsEnum = z.enum(NodeEnvs, 'Not a valid node environment');

const EnvSchema = z.object({
  NODE_ENV: NodeEnvsEnum,
  PORT: z.uint32('Express port must be a positive integer'),
  DATABASE_URL: z.url(),
  FIREBASE_PROJECT_ID: z.string().min(1).optional(),
  FIREBASE_CLIENT_EMAIL: z.email().optional(),
  FIREBASE_PRIVATE_KEY: z.string().min(1).optional(),
  JWT_SECRET: z.string().min(1).optional(),
});

// ===================== Validate Environment Variables ==================== //

{
  try {
    EnvSchema.parse(Env);
  } catch (err) {
    logger.err(err);
    throw err;
  }
}
