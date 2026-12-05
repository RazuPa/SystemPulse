import type {
  Incident,
  Service,
  ServiceStatus,
} from "../types/dashboard";

import {
  getIncidentDate,
  normalizeServiceStatus,
  normalizeSeverity,
} from "./dashboard";

/** One day in a service's history strip. */
export type StripDay = {
  /** Start of the day (local time), ms since epoch. */
  date: number;
  /** Worst state seen that day: ok, degraded or down. */
  level: "ok" | "warning" | "offline";
  incidents: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function levelFor(
  severity?: string
): StripDay["level"] {
  const s = normalizeSeverity(severity);

  return s === "critical" || s === "high"
    ? "offline"
    : "warning";
}

/**
 * Builds a day-by-day strip from reported incidents only.
 * Days without incidents are "ok"; today also reflects the
 * service's current status. No data is invented.
 */
export function buildDayStrip(
  service: Service,
  incidents: Incident[],
  days = 30,
  now = Date.now()
): StripDay[] {
  const today = startOfDay(now);

  const strip: StripDay[] = Array.from(
    { length: days },
    (_, i) => ({
      date: today - (days - 1 - i) * DAY_MS,
      level: "ok",
      incidents: 0,
    })
  );

  for (const incident of incidents) {
    if (incident.service !== service.name) {
      continue;
    }

    const at = getIncidentDate(incident);

    if (!at) {
      continue;
    }

    const index = Math.round(
      (startOfDay(at) - strip[0].date) /
        DAY_MS
    );

    if (index < 0 || index >= days) {
      continue;
    }

    const day = strip[index];
    const level = levelFor(incident.severity);

    day.incidents += 1;

    if (
      level === "offline" ||
      day.level === "ok"
    ) {
      day.level = level;
    }
  }

  const current: ServiceStatus =
    normalizeServiceStatus(service.status);

  const last = strip[days - 1];

  if (current === "offline") {
    last.level = "offline";
  } else if (
    current === "warning" &&
    last.level === "ok"
  ) {
    last.level = "warning";
  }

  return strip;
}
