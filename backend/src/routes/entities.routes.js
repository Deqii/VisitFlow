import express from 'express';
import { z } from 'zod';
import { sendValidationError } from '../utils/errors.js';

const listQuerySchema = z.object({
  segment: z.enum(['B2G', 'B2B'], {
    errorMap: () => ({ message: 'Select a valid segment.' }),
  }),
  search: z.string().trim().optional(),
});

export function createEntitiesRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const parsed = listQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    const { segment, search } = parsed.data;

    let masterSql = 'SELECT id, name, type, segment, region FROM entities WHERE segment = ?';
    const masterParams = [segment];

    if (search) {
      masterSql += " AND LOWER(name) LIKE LOWER('%' || ? || '%')";
      masterParams.push(search);
    }

    masterSql += ' ORDER BY name ASC, type ASC';

    const masterRows = db.prepare(masterSql).all(...masterParams);

    if (masterRows.length > 0) {
      return res.status(200).json({
        source: 'master',
        items: masterRows.map((row) => ({ ...row, source: 'master' })),
      });
    }

    let historySql = `SELECT entity_id AS id, entity_name AS name, entity_type AS type, segment, region
      FROM activities
      WHERE segment = ?`;
    const historyParams = [segment];

    if (search) {
      historySql += " AND LOWER(entity_name) LIKE LOWER('%' || ? || '%')";
      historyParams.push(search);
    }

    historySql += ' ORDER BY activities.id DESC';

    const historyRows = db.prepare(historySql).all(...historyParams);

    const seenIds = new Set();
    const seenKeys = new Set();
    const items = [];

    for (const row of historyRows) {
      const key = `${row.name.toLowerCase()}|${row.type.toLowerCase()}|${row.region.toLowerCase()}`;

      if (seenIds.has(row.id) || seenKeys.has(key)) {
        continue;
      }

      seenIds.add(row.id);
      seenKeys.add(key);
      items.push(row);
    }

    return res.status(200).json({ source: 'history', items });
  });

  return router;
}
