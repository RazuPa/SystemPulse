import cors from "cors";
import express from "express";

import { CLIENT_ORIGINS } from "./config.js";

import incidentsRouter from "./routes/incidents.js";
import overviewRouter from "./routes/overview.js";
import servicesRouter from "./routes/services.js";
import systemRouter from "./routes/system.js";

export function createApp() {
  const app = express();

// ============================================================
  
  app.use(
    cors({
      origin(
        origin,
        callback
      ) {
        if (!origin) {
          callback(null, true);
          return;
        }
  
        if (
          CLIENT_ORIGINS.includes(
            origin
          )
        ) {
          callback(null, true);
          return;
        }
  
        callback(
          new Error(
            "Origin not allowed by CORS."
          )
        );
      },
  
      methods: [
        "GET",
        "POST",
        "PATCH",
        "DELETE",
        "OPTIONS",
      ],
  
      allowedHeaders: [
        "Content-Type",
      ],
    })
  );
  
  
  app.use(express.json());

  app.use(systemRouter);
  app.use(servicesRouter);
  app.use(incidentsRouter);
  app.use(overviewRouter);

  return app;
}
