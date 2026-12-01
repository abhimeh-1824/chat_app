
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

import { Env } from '#src/common/constants/env.constants.ts';
import {
  InternalServerError,
  RouteError,
} from '#src/common/classes/route-errors.ts';

export interface AuthRequest extends Request {
  userId?: string;
}

function authenticate(
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): void {
  try {
    const token: unknown = req.cookies?.accessToken;

    if (typeof token !== 'string' || token.length === 0) {
      throw new RouteError(401, 'Authentication required');
    }

    const secret = Env.JWT_SECRET;
    if (!secret) {
      throw new InternalServerError('Authentication service is not configured');
    }

    const decoded = jwt.verify(token, secret);
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      !('userId' in decoded) ||
      typeof decoded.userId !== 'string'
    ) {
      throw new RouteError(401, 'Invalid or expired token');
    }

    req.userId = decoded.userId;

    next();
  } catch (error) {
    if (error instanceof RouteError) {
      next(error);
      return;
    }

    next(new RouteError(401, 'Invalid or expired token'));
  }
}

export default authenticate;
