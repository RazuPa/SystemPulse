import { CLIENT_ORIGINS, DATABASE_PATH, PORT } from "./config.js";
import "./db.js";
import { createApp } from "./app.js";

const app = createApp();

// ============================================================
// START SERVER
// ============================================================

app.listen(
  PORT,
  "0.0.0.0",
  () => {
    console.log("");
    console.log(
      "DashboardU API"
    );

    console.log(
      "----------------------------"
    );

    console.log(
      `Port: ${PORT}`
    );

    console.log(
      `Database: ${DATABASE_PATH}`
    );

    console.log(
      `Allowed origins: ${CLIENT_ORIGINS.join(
        ", "
      )}`
    );

    console.log(
      `Health: /api/health`
    );

    console.log("");
  }
);
