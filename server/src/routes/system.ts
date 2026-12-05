import { Router } from "express";


const router = Router();

// ============================================================
// ROOT
// ============================================================

router.get(
  "/",
  (_req, res) => {
    res.json({
      name: "DashboardU API",
      status: "running",
    });
  }
);

// ============================================================
// HEALTH
// ============================================================

router.get(
  "/api/health",
  (_req, res) => {
    res.json({
      status: "ok",
      timestamp:
        new Date().toISOString(),
    });
  }
);


export default router;
