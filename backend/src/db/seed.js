import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { createDatabase } from './connection.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '../..');

const DEMO_PASSWORD = 'sales1234';

const users = [
  { id: 1, name: 'Budi', email: 'budi@visitflow.test' },
  { id: 2, name: 'Sari', email: 'sari@visitflow.test' },
];

const entities = [
  { id: 'ent_sinar_jaya', name: 'Toko Sinar Jaya', type: 'Company', segment: 'B2B', region: 'Jakarta' },
  { id: 'ent_arsip_cendana', name: 'Dinas Arsip Cendana', type: 'Agency', segment: 'B2G', region: 'Surabaya' },
  { id: 'ent_melati_coop', name: 'Melati Jaya', type: 'Cooperative', segment: 'B2B', region: 'Cimahi' },
  { id: 'ent_melati_comp', name: 'Melati Jaya', type: 'Company', segment: 'B2B', region: 'Bandung' },
  { id: 'ent_balai_kenanga', name: 'Balai Pelatihan Kenanga', type: 'Agency', segment: 'B2G', region: 'Yogyakarta' },
  { id: 'ent_kantor_melati', name: 'Kantor Layanan Melati', type: 'Agency', segment: 'B2G', region: 'Bandung' },
  { id: 'ent_nusantara_medika', name: 'RSUD Nusantara Medika', type: 'Agency', segment: 'B2G', region: 'Semarang' },
  { id: 'ent_sumber_makmur', name: 'CV Sumber Makmur', type: 'Company', segment: 'B2B', region: 'Bekasi' },
];

const activities = [
  { entityId: 'ent_sinar_jaya', entityName: 'Toko Sinar Jaya', entityType: 'Company', segment: 'B2B', region: 'Jakarta', visitDate: '2026-12-16', status: 'NOT_VISITED', salesId: 1 },
  { entityId: 'ent_arsip_cendana', entityName: 'Dinas Arsip Cendana', entityType: 'Agency', segment: 'B2G', region: 'Surabaya', visitDate: '2026-12-15', status: 'NOT_VISITED', salesId: 2 },
  { entityId: 'ent_melati_coop', entityName: 'Melati Jaya', entityType: 'Cooperative', segment: 'B2B', region: 'Cimahi', visitDate: '2026-12-14', status: 'NOT_VISITED', salesId: 1 },
  { entityId: 'ent_melati_comp', entityName: 'Melati Jaya', entityType: 'Company', segment: 'B2B', region: 'Bandung', visitDate: '2026-12-11', status: 'VISITED', salesId: 1 },
  { entityId: 'ent_balai_kenanga', entityName: 'Balai Pelatihan Kenanga', entityType: 'Agency', segment: 'B2G', region: 'Yogyakarta', visitDate: '2026-12-10', status: 'VISITED', salesId: 2 },
  { entityId: 'ent_kantor_melati', entityName: 'Kantor Layanan Melati', entityType: 'Agency', segment: 'B2G', region: 'Bandung', visitDate: '2026-03-31', status: 'VISITED', salesId: 2 },
  { entityId: 'ent_kantor_melati', entityName: 'Kantor Layanan Melati', entityType: 'Agency', segment: 'B2G', region: 'Bandung', visitDate: '2026-03-15', status: 'VISITED', salesId: 1 },
  { entityId: 'hist_toko_harapan', entityName: 'Toko Harapan', entityType: 'Company', segment: 'B2B', region: 'Bogor', visitDate: '2026-03-02', status: 'NOT_VISITED', salesId: 1 },
];

export function seedDatabase(db) {
  const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 10);

  const insertUser = db.prepare(
    'INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)'
  );
  const insertEntity = db.prepare(
    'INSERT INTO entities (id, name, type, segment, region) VALUES (?, ?, ?, ?, ?)'
  );
  const insertActivity = db.prepare(
    'INSERT INTO activities (entity_id, entity_name, entity_type, segment, region, visit_date, status, sales_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );

  const runSeed = db.transaction(() => {
    db.exec('DELETE FROM activities; DELETE FROM entities; DELETE FROM users; DELETE FROM sqlite_sequence;');

    for (const user of users) {
      insertUser.run(user.id, user.name, user.email, passwordHash);
    }

    for (const entity of entities) {
      insertEntity.run(entity.id, entity.name, entity.type, entity.segment, entity.region);
    }

    for (const activity of activities) {
      insertActivity.run(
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
  });

  runSeed();
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const dbPath = path.resolve(backendRoot, process.env.DB_PATH ?? './data/visitflow.db');
  const db = createDatabase(dbPath);
  seedDatabase(db);
  db.close();
  console.log(`Seeded database at ${dbPath}`);
}
