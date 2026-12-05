// ============================================================
// ENVIRONMENT
// ============================================================

export const PORT = Number(
  process.env.PORT ?? 3001
);

export const DATABASE_PATH =
  process.env.DATABASE_PATH ??
  "dashboardu.db";

export const CLIENT_ORIGINS = (
  process.env.CLIENT_ORIGIN ??
  "http://localhost:5173"
)
  .split(",")
  .map((origin) =>
    origin.trim()
  )
  .filter(Boolean);

