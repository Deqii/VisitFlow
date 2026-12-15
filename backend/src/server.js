import 'dotenv/config';
import { DB_PATH, PORT } from './config.js';
import { createDatabase } from './db/connection.js';
import { createApp } from './app.js';

const db = createDatabase(DB_PATH);
const app = createApp(db);

app.listen(PORT, () => {
  console.log(`Visit Flow API listening on http://localhost:${PORT}`);
});
