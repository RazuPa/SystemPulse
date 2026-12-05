import { DatabaseSync } from "node:sqlite";

import { DATABASE_PATH } from "./config.js";

// ============================================================
// DATABASE
// ============================================================

export const db =
  new DatabaseSync(
    DATABASE_PATH
  );

// ============================================================
// TABLES
// ============================================================

db.exec(`
  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    status TEXT NOT NULL,
    response_time INTEGER NOT NULL,
    uptime REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS incidents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service TEXT NOT NULL,
    title TEXT NOT NULL,
    severity TEXT NOT NULL,
    timestamp TEXT NOT NULL
  );
`);

// ============================================================
// MIGRATIONS
// ============================================================

const incidentColumns = db
  .prepare(
    "PRAGMA table_info(incidents)"
  )
  .all() as Array<{
  name: string;
}>;

const incidentColumnNames =
  incidentColumns.map(
    (column) =>
      column.name
  );

if (
  !incidentColumnNames.includes(
    "status"
  )
) {
  db.exec(`
    ALTER TABLE incidents
    ADD COLUMN status TEXT NOT NULL DEFAULT 'active'
  `);
}

if (
  !incidentColumnNames.includes(
    "resolved_at"
  )
) {
  db.exec(`
    ALTER TABLE incidents
    ADD COLUMN resolved_at TEXT
  `);
}

// ============================================================
// SEED SERVICES
// ============================================================

const serviceCount = db
  .prepare(`
    SELECT COUNT(*) AS count
    FROM services
  `)
  .get() as {
  count: number;
};

if (serviceCount.count === 0) {
  const insertService =
    db.prepare(`
      INSERT INTO services
      (
        name,
        status,
        response_time,
        uptime
      )
      VALUES (?, ?, ?, ?)
    `);

  insertService.run(
    "Public API",
    "online",
    84,
    99.99
  );

  insertService.run(
    "Authentication",
    "online",
    112,
    99.97
  );

  insertService.run(
    "Database",
    "warning",
    268,
    99.91
  );

  insertService.run(
    "Reporting Service",
    "online",
    143,
    99.95
  );

  insertService.run(
    "Notification Worker",
    "offline",
    0,
    98.72
  );

  insertService.run(
    "File Storage",
    "online",
    96,
    99.98
  );
}

// ============================================================
// SEED INCIDENTS
// ============================================================

const incidentCount = db
  .prepare(`
    SELECT COUNT(*) AS count
    FROM incidents
  `)
  .get() as {
  count: number;
};

if (
  incidentCount.count === 0
) {
  const insertIncident =
    db.prepare(`
      INSERT INTO incidents
      (
        service,
        title,
        severity,
        timestamp,
        status
      )
      VALUES (?, ?, ?, ?, 'active')
    `);

  insertIncident.run(
    "Database",
    "Response time above threshold",
    "medium",
    new Date().toISOString()
  );

  insertIncident.run(
    "Notification Worker",
    "Service unavailable",
    "high",
    new Date().toISOString()
  );

  insertIncident.run(
    "Public API",
    "Service restarted successfully",
    "low",
    new Date().toISOString()
  );
}

