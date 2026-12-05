import { useEffect, useRef, useState } from "react";

import type { Service } from "../types/dashboard";

import {
  getResponseTime,
  normalizeServiceStatus,
} from "../utils/dashboard";

const POINTS = 40;
const TICK_MS = 1200;

export type LiveEvent = {
  id: number;
  at: number;
  tone: "info" | "warning" | "offline" | "online";
  text: string;
};

type Series = Record<string, number[]>;

function noise(): number {
  return Math.random() - 0.5;
}

/**
 * Simulated live latency per service.
 * The values are generated in the browser around each service's
 * recorded response time. They are NOT measurements, and the UI
 * says so. A service that is offline reads 0 ms.
 */
export function useLiveTelemetry(
  services: Service[],
  onSpike: (service: Service, value: number) => void
) {
  const [series, setSeries] = useState<Series>({});

  const servicesRef = useRef(services);
  const spikeRef = useRef(onSpike);
  const seriesRef = useRef<Series>({});
  const spikingRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    servicesRef.current = services;
    spikeRef.current = onSpike;
  });

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    function tick() {
      if (document.hidden) {
        return;
      }

      const next: Series = {};

      for (const service of servicesRef.current) {
        const key = String(service.id);
        const status = normalizeServiceStatus(
          service.status
        );
        const baseline = Math.max(
          getResponseTime(service),
          1
        );

        const prev =
          seriesRef.current[key] ??
          Array.from({ length: POINTS }, () =>
            status === "offline"
              ? 0
              : baseline *
                (1 +
                  noise() *
                    (status === "warning"
                      ? 0.4
                      : 0.14))
          );

        const last = prev[prev.length - 1];

        let value: number;

        if (status === "offline") {
          value = 0;
        } else {
          const swing =
            status === "warning" ? 0.5 : 0.16;

          const spike =
            status === "online" &&
            Math.random() < 0.025;

          value = Math.max(
            5,
            last +
              (baseline - last) * 0.3 +
              noise() * baseline * swing
          );

          if (spike) {
            value = baseline * (2.2 + Math.random());
          }
        }

        const spiking = value > baseline * 1.9;

        if (
          spiking &&
          !spikingRef.current.has(key)
        ) {
          spikingRef.current.add(key);
          spikeRef.current(service, value);
        } else if (!spiking) {
          spikingRef.current.delete(key);
        }

        next[key] = [...prev.slice(1), value];
      }

      seriesRef.current = next;
      setSeries(next);
    }

    tick();

    const id = window.setInterval(
      tick,
      reduced ? TICK_MS * 3 : TICK_MS
    );

    return () => window.clearInterval(id);
  }, []);

  return series;
}
