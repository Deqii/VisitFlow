import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createTestContext, loginAs, insertActivity } from './helpers.js';

function localToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

describe('GET /api/activities', () => {
  it('requires a session', async () => {
    const { app } = createTestContext();

    const res = await request(app).get('/api/activities');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('lists every visit newest first with a summary computed from the items', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/activities');

    expect(res.status).toBe(200);
    expect(res.body.items.map((item) => item.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(res.body.items[0].sales_name).toBe('Budi');
    expect(res.body.summary).toEqual({ total: 8, notVisited: 4, visited: 4 });
  });

  it('combines segment, status, date range and search', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/activities').query({
      segment: 'B2G',
      status: 'VISITED',
      from: '2026-03-01',
      to: '2026-03-31',
      search: 'melati',
    });

    expect(res.status).toBe(200);
    expect(res.body.items.map((item) => item.id)).toEqual([6, 7]);
    expect(res.body.summary.total).toBe(res.body.items.length);
    expect(res.body.summary).toEqual({ total: 2, notVisited: 0, visited: 2 });
  });

  it('includes visits that fall exactly on the date boundaries', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/activities').query({
      from: '2026-03-31',
      to: '2026-03-31',
    });

    expect(res.status).toBe(200);
    expect(res.body.items.map((item) => item.id)).toEqual([6]);
  });

  it('searches entity names case-insensitively', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/activities').query({ search: 'MELATI' });

    expect(res.status).toBe(200);
    expect(res.body.items.map((item) => item.id)).toEqual([3, 4, 6, 7]);
    expect(res.body.summary).toEqual({ total: 4, notVisited: 1, visited: 3 });
  });

  it('rejects from after to', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/activities').query({
      from: '2026-04-01',
      to: '2026-03-01',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields.from).toBe('Start date cannot be after end date.');
  });

  it.each([
    { field: 'segment', value: 'B2C' },
    { field: 'status', value: 'MAYBE' },
  ])('rejects an invalid $field value', async ({ field, value }) => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/activities').query({ [field]: value });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields[field]).toBeDefined();
  });

  it.each(['2026-02-30', '2026-13-01', '2026-3-1', 'not-a-date'])(
    'rejects the invalid date %s',
    async (value) => {
      const { app } = createTestContext();
      const { agent } = await loginAs(app);

      const res = await agent.get('/api/activities').query({ from: value });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  );

  it('computes nextVisit for the signed-in sales independently of filters', async () => {
    const { app, db } = createTestContext();
    insertActivity(db, {
      entityId: 'ent_sinar_jaya',
      entityName: 'Toko Sinar Jaya',
      entityType: 'Company',
      segment: 'B2B',
      region: 'Jakarta',
      visitDate: '2099-01-01',
      status: 'NOT_VISITED',
      salesId: 1,
    });
    const { agent } = await loginAs(app);

    const unfiltered = await agent.get('/api/activities');
    const filtered = await agent.get('/api/activities').query({
      segment: 'B2G',
      status: 'VISITED',
      search: 'melati',
    });

    expect(unfiltered.status).toBe(200);
    expect(filtered.status).toBe(200);
    expect(unfiltered.body.nextVisit).not.toBeNull();
    expect(unfiltered.body.nextVisit.sales_id).toBe(1);
    expect(unfiltered.body.nextVisit.status).toBe('NOT_VISITED');
    expect(unfiltered.body.nextVisit.visit_date >= localToday()).toBe(true);
    expect(unfiltered.body.nextVisit.sales_name).toBe('Budi');
    expect(filtered.body.nextVisit).toEqual(unfiltered.body.nextVisit);
  });

  it('returns the nearest upcoming not-visited visit owned by the signed-in sales', async () => {
    const { app, db } = createTestContext();
    db.prepare('UPDATE activities SET status = ? WHERE sales_id = ?').run('VISITED', 1);
    insertActivity(db, {
      entityId: 'ent_later',
      entityName: 'Later Visit',
      entityType: 'Company',
      segment: 'B2B',
      region: 'Jakarta',
      visitDate: '2099-01-05',
      status: 'NOT_VISITED',
      salesId: 1,
    });
    insertActivity(db, {
      entityId: 'ent_nearest',
      entityName: 'Nearest Visit',
      entityType: 'Company',
      segment: 'B2B',
      region: 'Jakarta',
      visitDate: '2099-01-01',
      status: 'NOT_VISITED',
      salesId: 1,
    });
    insertActivity(db, {
      entityId: 'ent_other_sales',
      entityName: 'Other Sales Visit',
      entityType: 'Company',
      segment: 'B2B',
      region: 'Jakarta',
      visitDate: '2099-01-01',
      status: 'NOT_VISITED',
      salesId: 2,
    });
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/activities');

    expect(res.status).toBe(200);
    expect(res.body.nextVisit.entity_name).toBe('Nearest Visit');
    expect(res.body.nextVisit.visit_date).toBe('2099-01-01');
    expect(res.body.nextVisit.sales_id).toBe(1);
  });

  it('returns null nextVisit when the signed-in sales has no upcoming not-visited visit', async () => {
    const { app, db } = createTestContext();
    db.prepare('UPDATE activities SET status = ? WHERE sales_id = ?').run('VISITED', 1);
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/activities');

    expect(res.status).toBe(200);
    expect(res.body.nextVisit).toBeNull();
  });
});

describe('POST /api/activities', () => {
  it('requires a session', async () => {
    const { app } = createTestContext();

    const res = await request(app).post('/api/activities').send({
      segment: 'B2B',
      entityId: 'ent_sinar_jaya',
      visitDate: '2026-12-20',
    });

    expect(res.status).toBe(401);
  });

  it('returns one message per missing field', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.post('/api/activities').send({});

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({
      segment: 'Select a segment first.',
      entityId: 'Select an entity from the list.',
      visitDate: 'Enter the visit date.',
    });
  });

  it('rejects an impossible visit date', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.post('/api/activities').send({
      segment: 'B2B',
      entityId: 'ent_sinar_jaya',
      visitDate: '2026-02-30',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.visitDate).toBe('Enter the visit date.');
  });

  it('returns 404 when the entity is unknown in master data and history', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.post('/api/activities').send({
      segment: 'B2B',
      entityId: 'ent_missing',
      visitDate: '2026-12-20',
    });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Selected entity was not found.' },
    });
  });

  it('rejects an entity from a different segment', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.post('/api/activities').send({
      segment: 'B2G',
      entityId: 'ent_sinar_jaya',
      visitDate: '2026-12-20',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.segment).toBe(
      'Selected entity does not belong to this segment.'
    );
  });

  it('creates a plan from master data using the session sales id', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.post('/api/activities').send({
      segment: 'B2B',
      entityId: 'ent_sinar_jaya',
      visitDate: '2026-12-20',
      sales_id: 2,
    });

    expect(res.status).toBe(201);
    expect(res.body.item).toMatchObject({
      entity_id: 'ent_sinar_jaya',
      entity_name: 'Toko Sinar Jaya',
      entity_type: 'Company',
      segment: 'B2B',
      region: 'Jakarta',
      visit_date: '2026-12-20',
      status: 'NOT_VISITED',
      sales_id: 1,
      sales_name: 'Budi',
    });

    const list = await agent.get('/api/activities').query({ search: 'sinar' });
    expect(list.body.items.map((item) => item.id)).toContain(res.body.item.id);
  });

  it('creates a plan from visit history when master data has no match', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.post('/api/activities').send({
      segment: 'B2B',
      entityId: 'hist_toko_harapan',
      visitDate: '2026-12-21',
    });

    expect(res.status).toBe(201);
    expect(res.body.item).toMatchObject({
      entity_id: 'hist_toko_harapan',
      entity_name: 'Toko Harapan',
      entity_type: 'Company',
      segment: 'B2B',
      region: 'Bogor',
      status: 'NOT_VISITED',
      sales_id: 1,
      sales_name: 'Budi',
    });
  });
});

describe('PATCH /api/activities/:id', () => {
  it('requires a session', async () => {
    const { app } = createTestContext();

    const res = await request(app).patch('/api/activities/1').send({ status: 'VISITED' });

    expect(res.status).toBe(401);
  });

  it.each(['abc', '0', '-1', '1.5'])('rejects the invalid id %s', async (id) => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.patch(`/api/activities/${id}`).send({ status: 'VISITED' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an invalid status', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.patch('/api/activities/1').send({ status: 'MAYBE' });

    expect(res.status).toBe(400);
    expect(res.body.error.fields.status).toBeDefined();
  });

  it('returns 404 for a missing activity', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.patch('/api/activities/9999').send({ status: 'VISITED' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('forbids another sales from editing and leaves the data unchanged', async () => {
    const { app, db } = createTestContext();
    const { agent } = await loginAs(app, 'sari@visitflow.test');

    const res = await agent.patch('/api/activities/1').send({ status: 'VISITED' });

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: { code: 'FORBIDDEN', message: 'Only Budi can edit.' },
    });
    expect(db.prepare('SELECT status FROM activities WHERE id = 1').get().status).toBe(
      'NOT_VISITED'
    );
  });

  it('lets the owner change the status', async () => {
    const { app, db } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.patch('/api/activities/1').send({ status: 'VISITED' });

    expect(res.status).toBe(200);
    expect(res.body.item).toMatchObject({ id: 1, status: 'VISITED', sales_name: 'Budi' });
    expect(db.prepare('SELECT status FROM activities WHERE id = 1').get().status).toBe(
      'VISITED'
    );
  });
});
