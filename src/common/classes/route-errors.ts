import HttpStatusCodes from '../constants/HttpStatusCodes.ts';

export class RouteError extends Error {
  readonly errors: unknown[];

  readonly status: number;

  constructor(status: number, message: string, errors: unknown[] = []) {
    super(message);
    this.name = 'RouteError';
    this.status = status;
    this.errors = errors;
  }
}

// notfound error
export class NotFoundError extends RouteError {
  constructor(message: string) {
    super(HttpStatusCodes.NOT_FOUND, message);
    this.name = 'NotFoundError';
  }
}

// bad request error
export class BadRequestError extends RouteError {
  constructor(message: string, errors: unknown[] = []) {
    super(HttpStatusCodes.BAD_REQUEST, message, errors);
    this.name = 'BadRequestError';
  }
}

// unauthorized error
export class UnauthorizedError extends RouteError {
  constructor(message: string) {
    super(HttpStatusCodes.UNAUTHORIZED, message);
    this.name = 'UnauthorizedError';
  }
}

// forbidden error
export class ForbiddenError extends RouteError {
  constructor(message: string) {
    super(HttpStatusCodes.FORBIDDEN, message);
    this.name = 'ForbiddenError';
  }
}

// internal server error
export class InternalServerError extends RouteError {
  constructor(message: string) {
    super(HttpStatusCodes.INTERNAL_SERVER_ERROR, message);
    this.name = 'InternalServerError';
  }
}

// conflict error
export class ConflictError extends RouteError {
  constructor(message: string) {
    super(HttpStatusCodes.CONFLICT, message);
    this.name = 'ConflictError';
  }
}

// validation failed error
export class ValidationError extends RouteError {
  constructor(message: string, errors: unknown[] = []) {
    super(HttpStatusCodes.UNPROCESSABLE_ENTITY, message, errors);
    this.name = 'ValidationError';
  }
}
