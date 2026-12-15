import { sendError } from '../utils/errors.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  console.error(err);

  return sendError(res, 500, 'INTERNAL_ERROR', 'Something went wrong on the server.');
}
