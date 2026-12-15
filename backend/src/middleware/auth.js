import jwt from 'jsonwebtoken';
import { COOKIE_NAME, JWT_SECRET } from '../config.js';
import { sendError } from '../utils/errors.js';

function reject(res) {
  return sendError(
    res,
    401,
    'UNAUTHORIZED',
    'Your session has ended. Please sign in again.'
  );
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];

  if (!token) {
    return reject(res);
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: Number(payload.sub),
      name: payload.name,
      email: payload.email,
    };
    return next();
  } catch {
    return reject(res);
  }
}
