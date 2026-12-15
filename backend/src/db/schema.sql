CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS entities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  segment TEXT NOT NULL CHECK (segment IN ('B2G', 'B2B')),
  region TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_id TEXT NOT NULL,
  entity_name TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  segment TEXT NOT NULL CHECK (segment IN ('B2G', 'B2B')),
  region TEXT NOT NULL,
  visit_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('NOT_VISITED', 'VISITED')) DEFAULT 'NOT_VISITED',
  sales_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (sales_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_activities_visit_date ON activities(visit_date DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_activities_segment ON activities(segment);
CREATE INDEX IF NOT EXISTS idx_activities_status ON activities(status);
CREATE INDEX IF NOT EXISTS idx_entities_segment ON entities(segment);
