import request from 'supertest';
import { createDatabase } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

export function createTestContext() {
  const db = createDatabase(':memory:');
  seedDatabase(db);
  const app = createApp(db);
  return { db, app };
}

export async function loginAs(app, email = 'budi@visitflow.test', password = 'sales1234') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password });
  return { agent, res };
}

export function insertActivity(db, activity) {
  db.prepare(
    `INSERT INTO activities
      (entity_id, entity_name, entity_type, segment, region, visit_date, status, sales_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    activity.entityId,
    activity.entityName,
    activity.entityType,
    activity.segment,
    activity.region,
    activity.visitDate,
    activity.status,
    activity.salesId
  );
}
