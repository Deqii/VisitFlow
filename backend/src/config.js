import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '..');

export const PORT = Number(process.env.PORT ?? 3001);

export const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret-change-in-production';

export const DB_PATH = process.env.DB_PATH
  ? path.resolve(backendRoot, process.env.DB_PATH)
  : path.join(backendRoot, 'data', 'visitflow.db');

export const COOKIE_NAME = 'visitflow_token';
