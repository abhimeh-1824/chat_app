import cookieParser from 'cookie-parser';
import cors from 'cors';
import { createRequire } from 'node:module';
import express, {
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import type { HelmetOptions } from 'helmet';
import logger from 'jet-logger';
import morgan from 'morgan';
import path from 'path';

import { RouteError } from './common/classes/route-errors.ts';
import HttpStatusCodes from './common/constants/HttpStatusCodes.ts';

import { Env, NodeEnvs } from './common/constants/env.constants.ts';
import { apiRouter, BASE_API_PATH } from './routers/index.ts';

const require = createRequire(import.meta.url);
const helmet = require('helmet') as (
  options?: Readonly<HelmetOptions>,
) => RequestHandler;

// ========================================================================= //
//                                   EXEC                                    //
// ========================================================================= //

const app = express();

// =============================== Middleware ============================== //

// Basic middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors({ origin: true, credentials: true }));

// Show routes called in console during development
if (Env.NODE_ENV === NodeEnvs.DEVELOPMENT) {
  app.use(morgan('dev'));
}

// Security
if (Env.NODE_ENV === NodeEnvs.PRODUCTION) {
  app.use(helmet());
}

// Add APIs, must be after middlewareS
app.use(BASE_API_PATH, apiRouter);

// Add error handler. `_next` must stay: Express only treats 4-arg middleware
// as an error handler.
app.use((err: Error, _: Request, res: Response, _next: NextFunction) => {
  if (err instanceof RouteError) {
    if (err.status >= HttpStatusCodes.INTERNAL_SERVER_ERROR) {
      console.error(err);
    }
    return res
      .status(err.status)
      .json({ error: err.message, errors: err.errors });
  }
  // Body-parser errors are client errors; don't expose the rejected body.
  if ('type' in err) {
    if (err.type === 'entity.parse.failed') {
      return res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ error: 'Invalid JSON' });
    }
    if (err.type === 'entity.too.large') {
      return res
        .status(HttpStatusCodes.PAYLOAD_TOO_LARGE)
        .json({ error: 'Request body too large' });
    }
  }
  console.error(err);
  return res
    .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
    .json({ error: 'Internal Server Error' });
});

// =========================== Front-end Content =========================== //

// Views/HTML directory (html)
const viewsDir = path.join(import.meta.dirname, 'views');
const staticDir = path.join(import.meta.dirname, 'public');

// Refresh the browser on changes. Imported lazily because livereload is a
// dev dependency and isn't installed in production.

app.use(express.static(staticDir));

// Nav to users pg by default
app.get('/', (_: Request, res: Response) => {
  return res.redirect('/chat');
});


app.get('/chat', (_: Request, res: Response) => {
  return res.sendFile('chat.html', { root: viewsDir });
});

// ========================================================================= //
//                                  EXPORT                                   //
// ========================================================================= //

export default app;
