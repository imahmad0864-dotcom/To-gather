import { ZodError } from 'zod';
import { AppError, ERROR_CODES, badRequest, notFound } from './errors.js';
import { logger } from './logger.js';

/**
 * Wrap an async route handler so rejected promises reach the error middleware.
 */
export function asyncHandler(fn) {
  return function asyncHandlerWrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function formatZodIssues(error) {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
    code: issue.code,
  }));
}

/**
 * Request validation middleware. Parses `req[source]` with a Zod schema and
 * stores the sanitized result on `req.valid[source]`; route handlers must read
 * from there (never from the raw input). Failures become VALIDATION_ERROR.
 */
export function validate(schema, source = 'body') {
  if (!schema || typeof schema.safeParse !== 'function') {
    throw new TypeError('validate() requires a Zod schema');
  }
  if (!['body', 'query', 'params'].includes(source)) {
    throw new TypeError(`validate() source must be body, query or params (received "${source}")`);
  }

  return function validateMiddleware(req, _res, next) {
    const input = source === 'body' ? req.body ?? {} : req[source] ?? {};
    const result = schema.safeParse(input);
    if (!result.success) {
      return next(badRequest('The request could not be processed.', formatZodIssues(result.error)));
    }
    req.valid = req.valid ?? {};
    req.valid[source] = result.data;
    return next();
  };
}

/**
 * Success envelope: `{ success: true, data, meta }`.
 */
export function sendSuccess(res, data = null, meta = {}, status = 200) {
  return res.status(status).json({
    success: true,
    data: data ?? null,
    meta: meta ?? {},
  });
}

/**
 * Error envelope: `{ success: false, error: { code, message, details } }`.
 */
export function sendError(res, { status = 500, code = ERROR_CODES.INTERNAL_ERROR, message = 'Something went wrong.', details = null } = {}) {
  return res.status(status).json({
    success: false,
    error: { code, message, details },
  });
}

export function notFoundHandler(_req, _res, next) {
  next(notFound());
}

function isJsonSyntaxError(err) {
  return (
    err instanceof SyntaxError &&
    err.status === 400 &&
    Object.prototype.hasOwnProperty.call(err, 'body')
  );
}

/**
 * Central error handler. Maps known error shapes onto the public envelope and
 * never leaks stack traces or internal messages for unexpected failures.
 */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const requestId = req?.id;
  let status = 500;
  let code = ERROR_CODES.INTERNAL_ERROR;
  let message = 'Something went wrong.';
  let details = null;

  if (err instanceof AppError) {
    status = err.status;
    code = err.code;
    message = err.expose ? err.message : 'Something went wrong.';
    details = err.expose ? err.details ?? null : null;
  } else if (err instanceof ZodError) {
    status = 400;
    code = ERROR_CODES.VALIDATION_ERROR;
    message = 'The request could not be processed.';
    details = formatZodIssues(err);
  } else if (isJsonSyntaxError(err)) {
    status = 400;
    code = ERROR_CODES.VALIDATION_ERROR;
    message = 'Malformed JSON body.';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    code = ERROR_CODES.VALIDATION_ERROR;
    message = 'Request body is too large.';
  }

  if (status >= 500) {
    logger.error({ err, requestId, status, code }, 'unhandled request error');
  } else {
    logger.warn({ requestId, status, code, message }, 'request rejected');
  }

  return sendError(res, { status, code, message, details });
}
