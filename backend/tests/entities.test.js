import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createTestContext, loginAs, insertActivity } from './helpers.js';

describe('GET /api/entities', () => {
  it('requires a session', async () => {
    const { app } = createTestContext();

    const res = await request(app).get('/api/entities').query({ segment: 'B2G' });

    expect(res.status).toBe(401);
  });

  it('requires a segment', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/entities');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields.segment).toBeDefined();
  });

  it('rejects an invalid segment', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/entities').query({ segment: 'B2C' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns master data ordered by name and type with a source tag', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/entities').query({ segment: 'B2G' });

    expect(res.status).toBe(200);
    expect(res.body.source).toBe('master');
    expect(res.body.items.map((item) => item.id)).toEqual([
      'ent_balai_kenanga',
      'ent_arsip_cendana',
      'ent_kantor_melati',
      'ent_nusantara_medika',
    ]);
    expect(res.body.items[0]).toEqual({
      id: 'ent_balai_kenanga',
      name: 'Balai Pelatihan Kenanga',
      type: 'Agency',
      segment: 'B2G',
      region: 'Yogyakarta',
      source: 'master',
    });
  });

  it('filters master data case-insensitively and tells same names apart by type', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/entities').query({ segment: 'B2B', search: 'MELATI' });

    expect(res.status).toBe(200);
    expect(res.body.source).toBe('master');
    expect(res.body.items.map((item) => item.id)).toEqual([
      'ent_melati_comp',
      'ent_melati_coop',
    ]);
    expect(res.body.items.map((item) => item.type)).toEqual(['Company', 'Cooperative']);
    expect(res.body.items.map((item) => item.region)).toEqual(['Bandung', 'Cimahi']);
  });

  it('falls back to history when master data has no match', async () => {
    const { app } = createTestContext();
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/entities').query({ segment: 'B2B', search: 'harapan' });

    expect(res.status).toBe(200);
    expect(res.body.source).toBe('history');
    expect(res.body.items).toEqual([
      {
        id: 'hist_toko_harapan',
        name: 'Toko Harapan',
        type: 'Company',
        segment: 'B2B',
        region: 'Bogor',
      },
    ]);
  });

  it('deduplicates repeated history activities for the same entity', async () => {
    const { app, db } = createTestContext();
    insertActivity(db, {
      entityId: 'hist_toko_harapan',
      entityName: 'Toko Harapan',
      entityType: 'Company',
      segment: 'B2B',
      region: 'Bogor',
      visitDate: '2026-02-01',
      status: 'VISITED',
      salesId: 2,
    });
    insertActivity(db, {
      entityId: 'hist_toko_harapan_other',
      entityName: 'Toko Harapan',
      entityType: 'Company',
      segment: 'B2B',
      region: 'Bogor',
      visitDate: '2026-01-01',
      status: 'NOT_VISITED',
      salesId: 1,
    });
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/entities').query({ segment: 'B2B', search: 'harapan' });

    expect(res.status).toBe(200);
    expect(res.body.source).toBe('history');
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toMatchObject({ name: 'Toko Harapan', region: 'Bogor' });
  });

  it('never returns duplicates from history', async () => {
    const { app, db } = createTestContext();
    const duplicate = {
      entityName: 'Dup Entity',
      entityType: 'Company',
      segment: 'B2B',
      region: 'Bogor',
      visitDate: '2026-01-01',
      status: 'VISITED',
      salesId: 1,
    };
    insertActivity(db, { ...duplicate, entityId: 'hist_dup_1' });
    insertActivity(db, { ...duplicate, entityId: 'hist_dup_1' });
    insertActivity(db, { ...duplicate, entityId: 'hist_dup_2' });
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/entities').query({ segment: 'B2B', search: 'dup' });

    expect(res.status).toBe(200);
    expect(res.body.source).toBe('history');
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].name).toBe('Dup Entity');
  });

  it('prefers master data over history when both could match', async () => {
    const { app, db } = createTestContext();
    insertActivity(db, {
      entityId: 'hist_melati_extra',
      entityName: 'Melati Jaya',
      entityType: 'Company',
      segment: 'B2B',
      region: 'Cimahi',
      visitDate: '2026-01-01',
      status: 'VISITED',
      salesId: 1,
    });
    const { agent } = await loginAs(app);

    const res = await agent.get('/api/entities').query({ segment: 'B2B', search: 'melati' });

    expect(res.status).toBe(200);
    expect(res.body.source).toBe('master');
    expect(res.body.items.map((item) => item.id)).toEqual([
      'ent_melati_comp',
      'ent_melati_coop',
    ]);
  });
});
