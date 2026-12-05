import { Router } from "express";

import { db } from "../db.js";
import { isValidServiceStatus } from "../validation.js";

const router = Router();

// ============================================================
// SERVICES - GET
// ============================================================

router.get(
  "/api/services",
  (_req, res) => {
    const services = db
      .prepare(`
        SELECT
          id,
          name,
          status,
          response_time AS responseTime,
          uptime
        FROM services
        ORDER BY id ASC
      `)
      .all();

    res.json(
      services
    );
  }
);

// ============================================================
// SERVICES - CREATE
// ============================================================

router.post(
  "/api/services",
  (req, res) => {
    const {
      name,
      status,
      responseTime,
      uptime,
    } = req.body;

    if (
      typeof name !== "string" ||
      name.trim() === ""
    ) {
      return res
        .status(400)
        .json({
          error:
            "Service name is required.",
        });
    }

    if (
      !isValidServiceStatus(
        status
      )
    ) {
      return res
        .status(400)
        .json({
          error:
            "Status must be online, warning, or offline.",
        });
    }

    const parsedResponseTime =
      Number(responseTime);

    const parsedUptime =
      Number(uptime);

    if (
      !Number.isFinite(
        parsedResponseTime
      ) ||
      parsedResponseTime < 0
    ) {
      return res
        .status(400)
        .json({
          error:
            "Response time must be 0 or greater.",
        });
    }

    if (
      !Number.isFinite(
        parsedUptime
      ) ||
      parsedUptime < 0 ||
      parsedUptime > 100
    ) {
      return res
        .status(400)
        .json({
          error:
            "Uptime must be between 0 and 100.",
        });
    }

    const existing =
      db
        .prepare(`
          SELECT id
          FROM services
          WHERE LOWER(name) = LOWER(?)
        `)
        .get(
          name.trim()
        );

    if (existing) {
      return res
        .status(409)
        .json({
          error:
            "A service with this name already exists.",
        });
    }

    const result = db
      .prepare(`
        INSERT INTO services
        (
          name,
          status,
          response_time,
          uptime
        )
        VALUES (?, ?, ?, ?)
      `)
      .run(
        name.trim(),
        status,
        Math.round(
          parsedResponseTime
        ),
        parsedUptime
      );

    const service = db
      .prepare(`
        SELECT
          id,
          name,
          status,
          response_time AS responseTime,
          uptime
        FROM services
        WHERE id = ?
      `)
      .get(
        result.lastInsertRowid
      );

    return res
      .status(201)
      .json(service);
  }
);

// ============================================================
// SERVICES - UPDATE
// ============================================================

router.patch(
  "/api/services/:id",
  (req, res) => {
    const serviceId =
      Number(
        req.params.id
      );

    if (
      !Number.isInteger(
        serviceId
      ) ||
      serviceId <= 0
    ) {
      return res
        .status(400)
        .json({
          error:
            "Invalid service ID.",
        });
    }

    const existingService =
      db
        .prepare(`
          SELECT
            id,
            name,
            status,
            response_time AS responseTime,
            uptime
          FROM services
          WHERE id = ?
        `)
        .get(
          serviceId
        ) as
        | {
            id: number;
            name: string;
            status: string;
            responseTime: number;
            uptime: number;
          }
        | undefined;

    if (
      !existingService
    ) {
      return res
        .status(404)
        .json({
          error:
            "Service not found.",
        });
    }

    const {
      status,
      responseTime,
      uptime,
    } = req.body;

    const nextStatus =
      status === undefined
        ? existingService.status
        : status;

    const nextResponseTime =
      responseTime ===
      undefined
        ? existingService.responseTime
        : Number(
            responseTime
          );

    const nextUptime =
      uptime === undefined
        ? existingService.uptime
        : Number(
            uptime
          );

    if (
      !isValidServiceStatus(
        nextStatus
      )
    ) {
      return res
        .status(400)
        .json({
          error:
            "Status must be online, warning, or offline.",
        });
    }

    if (
      !Number.isFinite(
        nextResponseTime
      ) ||
      nextResponseTime < 0
    ) {
      return res
        .status(400)
        .json({
          error:
            "Response time must be 0 or greater.",
        });
    }

    if (
      !Number.isFinite(
        nextUptime
      ) ||
      nextUptime < 0 ||
      nextUptime > 100
    ) {
      return res
        .status(400)
        .json({
          error:
            "Uptime must be between 0 and 100.",
        });
    }

    db.prepare(`
      UPDATE services
      SET
        status = ?,
        response_time = ?,
        uptime = ?
      WHERE id = ?
    `).run(
      nextStatus,
      Math.round(
        nextResponseTime
      ),
      nextUptime,
      serviceId
    );

    const updatedService =
      db
        .prepare(`
          SELECT
            id,
            name,
            status,
            response_time AS responseTime,
            uptime
          FROM services
          WHERE id = ?
        `)
        .get(
          serviceId
        );

    return res.json(
      updatedService
    );
  }
);

// ============================================================
// SERVICES - DELETE
// ============================================================

router.delete(
  "/api/services/:id",
  (req, res) => {
    const serviceId =
      Number(
        req.params.id
      );

    if (
      !Number.isInteger(
        serviceId
      ) ||
      serviceId <= 0
    ) {
      return res
        .status(400)
        .json({
          error:
            "Invalid service ID.",
        });
    }

    const existingService =
      db
        .prepare(`
          SELECT id
          FROM services
          WHERE id = ?
        `)
        .get(
          serviceId
        );

    if (
      !existingService
    ) {
      return res
        .status(404)
        .json({
          error:
            "Service not found.",
        });
    }

    db.prepare(`
      DELETE FROM services
      WHERE id = ?
    `).run(
      serviceId
    );

    return res.json({
      success: true,
    });
  }
);


export default router;
