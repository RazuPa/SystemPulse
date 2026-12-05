import { Router } from "express";

import { db } from "../db.js";

const router = Router();

// ============================================================
// OVERVIEW
// ============================================================

router.get(
  "/api/overview",
  (_req, res) => {
    const total = db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM services
      `)
      .get() as {
      count: number;
    };

    const online = db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM services
        WHERE status = 'online'
      `)
      .get() as {
      count: number;
    };

    const warning = db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM services
        WHERE status = 'warning'
      `)
      .get() as {
      count: number;
    };

    const offline = db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM services
        WHERE status = 'offline'
      `)
      .get() as {
      count: number;
    };

    const incidents = db
      .prepare(`
        SELECT COUNT(*) AS count
        FROM incidents
        WHERE status = 'active'
      `)
      .get() as {
      count: number;
    };

    const response = db
      .prepare(`
        SELECT AVG(response_time) AS average
        FROM services
        WHERE response_time > 0
      `)
      .get() as {
      average:
        | number
        | null;
    };

    const uptime = db
      .prepare(`
        SELECT AVG(uptime) AS average
        FROM services
      `)
      .get() as {
      average:
        | number
        | null;
    };

    res.json({
      totalServices:
        total.count,

      onlineServices:
        online.count,

      warningServices:
        warning.count,

      offlineServices:
        offline.count,

      activeIncidents:
        incidents.count,

      averageResponse:
        response.average ===
        null
          ? 0
          : Math.round(
              response.average
            ),

      averageUptime:
        uptime.average ===
        null
          ? 0
          : Number(
              uptime.average.toFixed(
                2
              )
            ),
    });
  }
);


export default router;
