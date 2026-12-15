import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { COOKIE_NAME, JWT_SECRET } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { sendError, sendValidationError } from '../utils/errors.js';

const loginSchema = z.object({
  email: z
    .string({
      required_error: 'Enter your email.',
      invalid_type_error: 'Enter your email.',
    })
    .trim()
    .min(1, 'Enter your email.'),
  password: z
    .string({
      required_error: 'Enter your password.',
      invalid_type_error: 'Enter your password.',
    })
    .min(1, 'Enter your password.'),
});

const TOKEN_TTL = '8h';

export function createAuthRouter(db) {
  const router = express.Router();

  router.post('/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body ?? {});

    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    const { email, password } = parsed.data;
    const user = db
      .prepare('SELECT id, name, email, password_hash FROM users WHERE LOWER(email) = LOWER(?)')
      .get(email);

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return sendError(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password. Try again.');
    }

    const token = jwt.sign(
      { sub: String(user.id), name: user.name, email: user.email },
      JWT_SECRET,
      { expiresIn: TOKEN_TTL }
    );

    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    });

    return res.status(200).json({
      user: { id: user.id, name: user.name, email: user.email },
    });
  });

  router.post('/logout', (req, res) => {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    return res.status(200).json({ ok: true });
  });

  router.get('/me', requireAuth, (req, res) => {
    return res.status(200).json({ user: req.user });
  });

  return router;
}
