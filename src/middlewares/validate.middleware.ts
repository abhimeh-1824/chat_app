
import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

import { BadRequestError } from '#src/common/classes/route-errors.ts';

interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

const validate = (schemas: ValidationSchemas): RequestHandler => {
  return (req, _res, next) => {
    for (const [source, schema] of Object.entries(schemas) as [
      keyof ValidationSchemas,
      ZodType,
    ][]) {
      if (!schema) continue;

      const result = schema.safeParse(req[source]);

      if (!result.success) {
        const details = result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }));

        return next(
          new BadRequestError(
            details[0]?.message ?? 'Invalid input data',
            details,
          ),
        );
      }

      if (source === 'body') {
        req.body = result.data;
      }
    }

    next();
  };
};

export default validate;
