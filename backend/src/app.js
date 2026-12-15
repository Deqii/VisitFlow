import express from 'express';
import cookieParser from 'cookie-parser';
import { createAuthRouter } from './routes/auth.routes.js';
import { createActivitiesRouter } from './routes/activities.routes.js';
import { createEntitiesRouter } from './routes/entities.routes.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import { sendError } from './utils/errors.js';

export function createApp(db) {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/activities', requireAuth, createActivitiesRouter(db));
  app.use('/api/entities', requireAuth, createEntitiesRouter(db));

  app.use((req, res) => {
    return sendError(res, 404, 'NOT_FOUND', 'Not found.');
  });

  app.use(errorHandler);

  return app;
}
