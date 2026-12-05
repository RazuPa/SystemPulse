# SystemPulse

SystemPulse is a full-stack monitoring dashboard for tracking service health, incidents, uptime, response times, and operational analytics.

The project was developed as a portfolio project to practice full-stack development with React, TypeScript, Express, and SQLite.

## Live Demo

https://razupa.github.io/SystemPulse/

## Repository

https://github.com/RazuPa/SystemPulse

## Features

- Service monitoring
- Service status tracking
- Incident reporting
- Incident editing
- Incident resolution
- Incident history
- Service management
- Overview dashboard
- Uptime statistics
- Response time monitoring
- Analytics and charts
- SQLite database persistence in the local full-stack version

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Recharts
- CSS

### Backend

- Node.js
- Express
- TypeScript
- SQLite

### Tools

- Git
- GitHub
- GitHub Actions
- GitHub Pages

## Project Structure

```text
SystemPulse/
├── client/                    React + TypeScript (Vite)
│   └── src/
│       ├── pages/             One component per view (overview, services, incidents, history, analytics)
│       ├── components/        Reusable UI: modals, rows, charts, sidebar
│       ├── hooks/             useDashboardMetrics: derived data (counts, filters, chart series)
│       ├── services/          API client with a browser-storage demo mode
│       ├── constants/         Chart colours
│       ├── data/              Demo seed data
│       ├── types/             Shared TypeScript types
│       └── utils/             Normalisation and formatting helpers
│
├── server/                    Express + SQLite (node:sqlite)
│   └── src/
│       ├── index.ts           Entry point: starts the server
│       ├── app.ts             Builds the Express app (CORS, JSON, routers)
│       ├── config.ts          Environment variables
│       ├── db.ts              Connection, tables, migrations, seed data
│       ├── validation.ts      Input validation helpers
│       └── routes/            system, services, incidents, overview
│
├── .github/workflows/         Deploys the client to GitHub Pages
└── README.md
```

## Architecture

```text
Browser (React)  ──HTTP/JSON──▶  Express routers  ──▶  SQLite
      │                              │
      └─ demo mode: browser storage  └─ validation + CORS allow-list
         (used on GitHub Pages)
```

- **Two run modes.** Locally the client talks to the Express API. On GitHub Pages there is no backend, so the client falls back to demo data in browser storage.
- **Server layers.** Configuration, database setup, validation and routes live in separate modules, and `app.ts` wires them together. The API behaviour is unchanged from before the split.
- **Configuration.** The server reads `PORT`, `DATABASE_PATH` and `CLIENT_ORIGIN` from the environment. The client reads `VITE_API_URL` (see `client/.env.example`).
- **Known next step.** `client/src/App.tsx` still holds most of the state and handlers and is the next candidate to split into feature hooks.
