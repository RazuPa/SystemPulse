import { Router } from "express";

import { db } from "../db.js";
import { isValidSeverity } from "../validation.js";

const router = Router();

// ============================================================
// INCIDENTS - ACTIVE
// ============================================================

router.get(
  "/api/incidents",
  (_req, res) => {
    const incidents =
      db
        .prepare(`
          SELECT
            id,
            service,
            title,
            severity,
            timestamp,
            status,
            resolved_at AS resolvedAt
          FROM incidents
          WHERE status = 'active'
          ORDER BY id DESC
        `)
        .all();

    res.json(
      incidents
    );
  }
);

// ============================================================
// INCIDENTS - HISTORY
// ============================================================

router.get(
  "/api/incidents/history",
  (_req, res) => {
    const incidents =
      db
        .prepare(`
          SELECT
            id,
            service,
            title,
            severity,
            timestamp,
            status,
            resolved_at AS resolvedAt
          FROM incidents
          ORDER BY id DESC
        `)
        .all();

    res.json(
      incidents
    );
  }
);

// ============================================================
// INCIDENTS - CREATE
// ============================================================

router.post(
  "/api/incidents",
  (req, res) => {
    const {
      service,
      title,
      severity,
    } = req.body;

    if (
      typeof service !==
        "string" ||
      service.trim() === ""
    ) {
      return res
        .status(400)
        .json({
          error:
            "Service is required.",
        });
    }

    if (
      typeof title !==
        "string" ||
      title.trim() === ""
    ) {
      return res
        .status(400)
        .json({
          error:
            "Incident title is required.",
        });
    }

    if (
      !isValidSeverity(
        severity
      )
    ) {
      return res
        .status(400)
        .json({
          error:
            "Severity must be critical, high, medium, low, or info.",
        });
    }

    const existingService =
      db
        .prepare(`
          SELECT id
          FROM services
          WHERE name = ?
        `)
        .get(
          service.trim()
        );

    if (
      !existingService
    ) {
      return res
        .status(400)
        .json({
          error:
            "Selected service does not exist.",
        });
    }

    const timestamp =
      new Date().toISOString();

    const result = db
      .prepare(`
        INSERT INTO incidents
        (
          service,
          title,
          severity,
          timestamp,
          status
        )
        VALUES (?, ?, ?, ?, 'active')
      `)
      .run(
        service.trim(),
        title.trim(),
        severity,
        timestamp
      );

    const newIncident =
      db
        .prepare(`
          SELECT
            id,
            service,
            title,
            severity,
            timestamp,
            status,
            resolved_at AS resolvedAt
          FROM incidents
          WHERE id = ?
        `)
        .get(
          result.lastInsertRowid
        );

    return res
      .status(201)
      .json(
        newIncident
      );
  }
);

// ============================================================
// INCIDENTS - UPDATE
// ============================================================

router.patch(
  "/api/incidents/:id",
  (req, res) => {
    const incidentId =
      Number(
        req.params.id
      );

    if (
      !Number.isInteger(
        incidentId
      ) ||
      incidentId <= 0
    ) {
      return res
        .status(400)
        .json({
          error:
            "Invalid incident ID.",
        });
    }

    const existing =
      db
        .prepare(`
          SELECT
            id,
            service,
            title,
            severity,
            timestamp,
            status,
            resolved_at AS resolvedAt
          FROM incidents
          WHERE id = ?
        `)
        .get(
          incidentId
        );

    if (!existing) {
      return res
        .status(404)
        .json({
          error:
            "Incident not found.",
        });
    }

    const {
      service,
      title,
      severity,
    } = req.body;

    if (
      typeof service !==
        "string" ||
      service.trim() === ""
    ) {
      return res
        .status(400)
        .json({
          error:
            "Service is required.",
        });
    }

    if (
      typeof title !==
        "string" ||
      title.trim() === ""
    ) {
      return res
        .status(400)
        .json({
          error:
            "Incident title is required.",
        });
    }

    if (
      !isValidSeverity(
        severity
      )
    ) {
      return res
        .status(400)
        .json({
          error:
            "Invalid severity.",
        });
    }

    const existingService =
      db
        .prepare(`
          SELECT id
          FROM services
          WHERE name = ?
        `)
        .get(
          service.trim()
        );

    if (
      !existingService
    ) {
      return res
        .status(400)
        .json({
          error:
            "Selected service does not exist.",
        });
    }

    db.prepare(`
      UPDATE incidents
      SET
        service = ?,
        title = ?,
        severity = ?
      WHERE id = ?
    `).run(
      service.trim(),
      title.trim(),
      severity,
      incidentId
    );

    const updatedIncident =
      db
        .prepare(`
          SELECT
            id,
            service,
            title,
            severity,
            timestamp,
            status,
            resolved_at AS resolvedAt
          FROM incidents
          WHERE id = ?
        `)
        .get(
          incidentId
        );

    return res.json(
      updatedIncident
    );
  }
);

// ============================================================
// INCIDENTS - DELETE
// ============================================================

router.delete(
  "/api/incidents/:id",
  (req, res) => {
    const incidentId =
      Number(
        req.params.id
      );

    if (
      !Number.isInteger(
        incidentId
      ) ||
      incidentId <= 0
    ) {
      return res
        .status(400)
        .json({
          error:
            "Invalid incident ID.",
        });
    }

    const existing =
      db
        .prepare(`
          SELECT id
          FROM incidents
          WHERE id = ?
        `)
        .get(
          incidentId
        );

    if (!existing) {
      return res
        .status(404)
        .json({
          error:
            "Incident not found.",
        });
    }

    db.prepare(`
      DELETE FROM incidents
      WHERE id = ?
    `).run(
      incidentId
    );

    return res.json({
      success: true,
    });
  }
);

// ============================================================
// INCIDENTS - RESOLVE
// ============================================================

router.patch(
  "/api/incidents/:id/resolve",
  (req, res) => {
    const incidentId =
      Number(
        req.params.id
      );

    if (
      !Number.isInteger(
        incidentId
      ) ||
      incidentId <= 0
    ) {
      return res
        .status(400)
        .json({
          error:
            "Invalid incident ID.",
        });
    }

    const incident =
      db
        .prepare(`
          SELECT
            id,
            status
          FROM incidents
          WHERE id = ?
        `)
        .get(
          incidentId
        ) as
        | {
            id: number;
            status: string;
          }
        | undefined;

    if (!incident) {
      return res
        .status(404)
        .json({
          error:
            "Incident not found.",
        });
    }

    if (
      incident.status ===
      "resolved"
    ) {
      return res
        .status(409)
        .json({
          error:
            "Incident is already resolved.",
        });
    }

    const resolvedAt =
      new Date().toISOString();

    db.prepare(`
      UPDATE incidents
      SET
        status = 'resolved',
        resolved_at = ?
      WHERE id = ?
    `).run(
      resolvedAt,
      incidentId
    );

    const resolvedIncident =
      db
        .prepare(`
          SELECT
            id,
            service,
            title,
            severity,
            timestamp,
            status,
            resolved_at AS resolvedAt
          FROM incidents
          WHERE id = ?
        `)
        .get(
          incidentId
        );

    return res.json(
      resolvedIncident
    );
  }
);


export default router;
