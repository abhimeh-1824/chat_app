## About

This project was created with [express-generator-typescript](https://github.com/seanpmaxwell/express-generator-typescript). It requires Node.js 22.18+ (22.x), 24.x, or 26+.

The original template follows the [TypeScript best practices](https://github.com/seanpmaxwell/Typescript-Best-Practices).

<p align="center">· · ·</p>

## Available Scripts

### `npm run dev`

Run the server in development at http://localhost:3000. The server restarts when you change server code, and the browser refreshes when you change server code or anything in `src/public` or `src/views`.

> **Note:** Node runs your `.ts` files directly with Node's built-in [type stripping](https://nodejs.org/api/typescript.html), which doesn't check for TypeScript errors. Run `npm run build` (or `npm run typecheck`) to check for them.

### `npm run lint`

Check the code with ESLint.

### `npm run build`

Run the TypeScript check. Node executes the `.ts` source directly, so this project does not emit a separate build directory.

### `npm run format`

Format project files with Prettier.

### `npm start`

Run the server in production mode. There's no build step: like `npm run dev`, this runs the `.ts` files in `src/` directly, so run `npm run typecheck` and `npm run lint` before you deploy.

### `npm run typecheck`

Check for TypeScript errors.

### `npm run install:clean`

Delete `node_modules/` and `package-lock.json`, then reinstall all dependencies.

<p align="center">· · ·</p>

## Tech Stack

- **Language**: [TypeScript](https://www.typescriptlang.org/) (strict mode, ES modules)
- **Web server framework**: [Express](https://expressjs.com/en/) (v5)
- **Security headers**: [helmet](https://helmet.js.org/) (production only)
- **Logging**
  - **Request logging**: [morgan](https://github.com/expressjs/morgan) (development only)
  - **General logging**: [jet-logger](https://github.com/seanpmaxwell/jet-logger)
- **Validation**: [zod](https://github.com/colinhacks/zod)
  - **Middleware Validation**: [express-zod-safe](https://github.com/AngaBlue/express-zod-safe)
- **Environment variables**: Node's built-in [`--env-file`](https://nodejs.org/api/cli.html#--env-fileconfig) loads the selected `config/.env.*` file
- **Database**: Supabase PostgreSQL via Drizzle ORM and the `DATABASE_URL` connection string
- **Firestore**: Firebase Admin SDK, initialized on demand from the `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` environment variables
- **Reloading**: Node's built-in [`--watch`](https://nodejs.org/api/cli.html#--watch) (restarts the server) and [livereload](https://github.com/napcs/node-livereload) + [connect-livereload](https://github.com/intesso/connect-livereload) (refreshes the browser)
- **Linting**: [ESLint](https://eslint.org) with [typescript-eslint](https://typescript-eslint.io/packages/typescript-eslint) and [eslint-plugin-n](https://github.com/eslint-community/eslint-plugin-n)
- **Formatting**: [Prettier](https://prettier.io) with [@trivago/prettier-plugin-sort-imports](https://github.com/trivago/prettier-plugin-sort-imports)
- **Type checking**: `tsc` (`npm run build` or `npm run typecheck`)

<p align="center">· · ·</p>

## Additional Notes

- Imports name the `.ts` file (`./server.ts`), because Node runs the source files directly. `#src/*` imports are [subpath imports](https://nodejs.org/api/packages.html#subpath-imports) set up in `package.json` that point at `src/*`.
- Set Supabase's PostgreSQL connection string as `DATABASE_URL` in the ignored `config/.env.development` for local development. Set the production `DATABASE_URL` in your deployment environment. Do not commit connection strings.
- Each feature keeps its Drizzle table definitions in its existing `*.model.ts` file (for example `src/user/user.model.ts`). Drizzle Kit loads all `src/**/*.model.ts` files together, so related tables can stay beside their feature code instead of creating one file per table. Generate reviewed migration files with `npm run db:generate`, then apply them explicitly with `npm run db:migrate`; both migrations and app traffic use `DATABASE_URL`. Use a direct Supabase connection string for Drizzle migrations. Migrations are not applied automatically at app startup. The nullable `password_hash` column is not exposed by the user API; authentication code must hash passwords before storing them.
- `src/db/sql.db.ts` owns the shared Postgres pool, Drizzle database, and startup connection check. `src/db/firebase.db.ts` initializes Firestore on demand with service-account credentials; write the private key with escaped `\n` sequences. Do not commit credentials or service-account JSON files.
- User feature code, including its route paths, is grouped under `src/user/`: routes, controller logic, database queries, table schema, model, types, and validation are kept together.

## Chat API

Chat endpoints are mounted under `/api` and require the authenticated user cookie:

- Open the chat interface at `/chat`
- `POST /api/chat/create`
- `POST /api/chat/:chatId/message/send`
- `GET /api/chat/:chatId/messages?limit=50`
- `POST /api/chat/:chatId/message/:messageId/read`
- `POST /api/chat/:chatId/lastseen`
- `GET /api/user/:userId/chats`

Chat and membership records use PostgreSQL. Messages, read receipts, and last-seen markers use Firestore under each chat's document path. Chat API access checks the authenticated user's identity and PostgreSQL membership. Confirm the local Drizzle migrations match the models and are applied before using these endpoints.
