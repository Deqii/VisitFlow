import express from 'express';
import { z } from 'zod';
import { sendError, sendValidationError } from '../utils/errors.js';

const segmentEnum = z.enum(['B2G', 'B2B'], {
  errorMap: () => ({ message: 'Select a valid segment.' }),
});

const statusEnum = z.enum(['NOT_VISITED', 'VISITED'], {
  errorMap: () => ({ message: 'Select a valid status.' }),
});

function isCalendarDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isoDate(message) {
  return z
    .string({ required_error: message, invalid_type_error: message })
    .refine(isCalendarDate, message);
}

const listQuerySchema = z
  .object({
    segment: segmentEnum.optional(),
    status: statusEnum.optional(),
    from: isoDate('Enter a valid start date.').optional(),
    to: isoDate('Enter a valid end date.').optional(),
    search: z.string().trim().optional(),
  })
  .refine((query) => !(query.from && query.to && query.from > query.to), {
    message: 'Start date cannot be after end date.',
    path: ['from'],
  });

const createSchema = z.object({
  segment: z.enum(['B2G', 'B2B'], {
    errorMap: () => ({ message: 'Select a segment first.' }),
  }),
  entityId: z
    .string({
      required_error: 'Select an entity from the list.',
      invalid_type_error: 'Select an entity from the list.',
    })
    .trim()
    .min(1, 'Select an entity from the list.'),
  visitDate: isoDate('Enter the visit date.'),
});

const updateSchema = z.object({
  status: z.enum(['NOT_VISITED', 'VISITED'], {
    errorMap: () => ({ message: 'Select a valid status.' }),
  }),
});

const ACTIVITY_WITH_SALES = `SELECT a.*, u.name AS sales_name
  FROM activities a
  JOIN users u ON u.id = a.sales_id`;

function parseId(raw) {
  if (!/^[1-9]\d*$/.test(raw)) {
    return null;
  }

  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

export function createActivitiesRouter(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const parsed = listQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    const { segment, status, from, to, search } = parsed.data;

    let sql = `${ACTIVITY_WITH_SALES} WHERE 1 = 1`;
    const params = [];

    if (segment) {
      sql += ' AND a.segment = ?';
      params.push(segment);
    }

    if (status) {
      sql += ' AND a.status = ?';
      params.push(status);
    }

    if (from) {
      sql += ' AND a.visit_date >= ?';
      params.push(from);
    }

    if (to) {
      sql += ' AND a.visit_date <= ?';
      params.push(to);
    }

    if (search) {
      sql += " AND LOWER(a.entity_name) LIKE LOWER('%' || ? || '%')";
      params.push(search);
    }

    sql += ' ORDER BY a.visit_date DESC, a.id DESC';

    const items = db.prepare(sql).all(...params);
    const visited = items.filter((item) => item.status === 'VISITED').length;
    const summary = {
      total: items.length,
      notVisited: items.length - visited,
      visited,
    };

    const nextVisit =
      db
        .prepare(
          `${ACTIVITY_WITH_SALES}
           WHERE a.sales_id = ?
             AND a.status = 'NOT_VISITED'
             AND a.visit_date >= date('now', 'localtime')
           ORDER BY a.visit_date ASC, a.id ASC
           LIMIT 1`
        )
        .get(req.user.id) ?? null;

    return res.status(200).json({ items, summary, nextVisit });
  });

  router.post('/', (req, res) => {
    const parsed = createSchema.safeParse(req.body ?? {});

    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    const { segment, entityId, visitDate } = parsed.data;

    let entity = db
      .prepare('SELECT id, name, type, segment, region FROM entities WHERE id = ?')
      .get(entityId);

    if (!entity) {
      const history = db
        .prepare(
          `SELECT entity_id, entity_name, entity_type, segment, region
           FROM activities
           WHERE entity_id = ?
           ORDER BY id DESC
           LIMIT 1`
        )
        .get(entityId);

      if (history) {
        entity = {
          id: history.entity_id,
          name: history.entity_name,
          type: history.entity_type,
          segment: history.segment,
          region: history.region,
        };
      }
    }

    if (!entity) {
      return sendError(res, 404, 'NOT_FOUND', 'Selected entity was not found.');
    }

    if (entity.segment !== segment) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid input', {
        fields: { segment: 'Selected entity does not belong to this segment.' },
      });
    }

    const info = db
      .prepare(
        `INSERT INTO activities
          (entity_id, entity_name, entity_type, segment, region, visit_date, status, sales_id)
         VALUES (?, ?, ?, ?, ?, ?, 'NOT_VISITED', ?)`
      )
      .run(entity.id, entity.name, entity.type, segment, entity.region, visitDate, req.user.id);

    const item = db
      .prepare(`${ACTIVITY_WITH_SALES} WHERE a.id = ?`)
      .get(info.lastInsertRowid);

    return res.status(201).json({ item });
  });

  router.patch('/:id', (req, res) => {
    const id = parseId(req.params.id);

    if (id === null) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid input', {
        fields: { id: 'Select a valid activity.' },
      });
    }

    const parsed = updateSchema.safeParse(req.body ?? {});

    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    const row = db.prepare(`${ACTIVITY_WITH_SALES} WHERE a.id = ?`).get(id);

    if (!row) {
      return sendError(res, 404, 'NOT_FOUND', 'Activity was not found.');
    }

    if (row.sales_id !== req.user.id) {
      return sendError(res, 403, 'FORBIDDEN', `Only ${row.sales_name} can edit.`);
    }

    db.prepare("UPDATE activities SET status = ?, updated_at = datetime('now') WHERE id = ?").run(
      parsed.data.status,
      id
    );

    const item = db.prepare(`${ACTIVITY_WITH_SALES} WHERE a.id = ?`).get(id);

    return res.status(200).json({ item });
  });

  return router;
}
