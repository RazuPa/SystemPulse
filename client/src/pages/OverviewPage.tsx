import {
  useCallback,
  useMemo,
  useState,
} from "react";

import DayStrip from "../components/DayStrip";
import IncidentRow from "../components/IncidentRow";
import Sparkline from "../components/Sparkline";

import { useLiveTelemetry } from "../hooks/useLiveTelemetry";
import type { LiveEvent } from "../hooks/useLiveTelemetry";

import { buildDayStrip } from "../utils/dayStrip";
import {
  getResponseTime,
  normalizeServiceStatus,
} from "../utils/dashboard";

import type {
  Incident,
  Overview,
  Service,
} from "../types/dashboard";

export type Scenario = "outage" | "slow" | "recover";

type OverviewPageProps = {
  services: Service[];
  incidents: Incident[];
  incidentHistory?: Incident[];

  overview: Overview | null;

  resolvingIncidentId: number | string | null;

  onServiceDetails: (service: Service) => void;
  onIncidentDetails: (incident: Incident) => void;
  onResolveIncident: (incident: Incident) => void;

  /** Applies a try-it scenario and resolves with a log line. */
  onScenario: (
    service: Service,
    mode: Scenario
  ) => Promise<string>;
};

const MAX_EVENTS = 8;

function formatTime(at: number): string {
  return new Date(at).toLocaleTimeString(
    undefined,
    {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }
  );
}

function OverviewPage({
  services,
  incidents,
  incidentHistory = [],
  overview,
  resolvingIncidentId,
  onServiceDetails,
  onIncidentDetails,
  onResolveIncident,
  onScenario,
}: OverviewPageProps) {
  // ------------------------------------------------------------
  // Numbers (server overview first, local fallback second)
  // ------------------------------------------------------------

  const count = (status: string) =>
    services.filter(
      (service) =>
        normalizeServiceStatus(service.status) ===
        status
    ).length;

  const totalServices =
    overview?.totalServices ?? services.length;

  const onlineServices =
    overview?.onlineServices ?? count("online");

  const warningServices =
    overview?.warningServices ?? count("warning");

  const offlineServices =
    overview?.offlineServices ?? count("offline");

  const activeIncidents =
    overview?.activeIncidents ?? incidents.length;

  const averageUptime = Number(
    overview?.averageUptime ?? 0
  ).toFixed(2);

  const averageResponse = Math.round(
    Number(overview?.averageResponse ?? 0)
  );

  const needAttention =
    warningServices + offlineServices;

  const tone =
    offlineServices > 0
      ? "offline"
      : warningServices > 0
        ? "warning"
        : "online";

  const verdict =
    totalServices === 0
      ? "No services are being monitored yet"
      : needAttention === 0
        ? "All services are running normally"
        : `${needAttention} of ${totalServices} ${
            needAttention === 1
              ? "service needs"
              : "services need"
          } attention`;

  const detail = [
    offlineServices > 0
      ? `${offlineServices} offline`
      : null,
    warningServices > 0
      ? `${warningServices} degraded`
      : null,
    activeIncidents > 0
      ? `${activeIncidents} active ${
          activeIncidents === 1
            ? "incident"
            : "incidents"
        }`
      : "No active incidents",
  ]
    .filter(Boolean)
    .join(" · ");

  // ------------------------------------------------------------
  // Live layer: simulated telemetry, event log, scenarios
  // ------------------------------------------------------------

  const [events, setEvents] = useState<LiveEvent[]>(
    []
  );

  const [selectedId, setSelectedId] = useState<
    string | null
  >(null);

  const [busy, setBusy] = useState(false);

  const log = useCallback(
    (tone: LiveEvent["tone"], text: string) => {
      setEvents((current) =>
        [
          {
            id: Date.now() + Math.random(),
            at: Date.now(),
            tone,
            text,
          },
          ...current,
        ].slice(0, MAX_EVENTS)
      );
    },
    []
  );

  const series = useLiveTelemetry(
    services,
    useCallback(
      (service: Service, value: number) =>
        log(
          "warning",
          `${service.name} latency spike: ${Math.round(
            value
          )} ms`
        ),
      [log]
    )
  );

  const selected =
    services.find(
      (service) => String(service.id) === selectedId
    ) ?? null;

  const allIncidents = useMemo(
    () => [...incidents, ...incidentHistory],
    [incidents, incidentHistory]
  );

  async function run(mode: Scenario) {
    if (!selected || busy) {
      return;
    }

    try {
      setBusy(true);

      const message = await onScenario(
        selected,
        mode
      );

      log(
        mode === "recover" ? "online" : "offline",
        message
      );
    } catch (error) {
      log(
        "offline",
        error instanceof Error
          ? error.message
          : "Scenario failed."
      );
    } finally {
      setBusy(false);
    }
  }

  const selectedStatus = selected
    ? normalizeServiceStatus(selected.status)
    : null;

  return (
    <>
      <section
        className={`verdict ${tone}`}
        aria-live="polite"
      >
        <h3 className="verdict-title">{verdict}</h3>

        <p className="verdict-detail">{detail}</p>

        <dl className="verdict-stats">
          <div>
            <dt>Operational</dt>
            <dd>
              {onlineServices}
              <small> of {totalServices}</small>
            </dd>
          </div>

          <div>
            <dt>Average response</dt>
            <dd>
              {averageResponse}
              <small> ms</small>
            </dd>
          </div>

          <div>
            <dt>Average uptime</dt>
            <dd>
              {averageUptime}
              <small>%</small>
            </dd>
          </div>

          <div>
            <dt>Active incidents</dt>
            <dd>{activeIncidents}</dd>
          </div>
        </dl>
      </section>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Services</h3>

              <p className="panel-note">
                Select a service to try an outage.
                Graphs show simulated latency; the
                30-day bars come from reported
                incidents.
              </p>
            </div>
          </div>

          <div className="status-board">
            {services.length === 0 ? (
              <div className="empty-state">
                No services yet. Add one on the
                Services page.
              </div>
            ) : (
              services.map((service) => {
                const status =
                  normalizeServiceStatus(
                    service.status
                  );

                const key = String(service.id);

                const values = series[key];

                const now = values
                  ? Math.round(
                      values[values.length - 1]
                    )
                  : getResponseTime(service);

                return (
                  <div
                    key={key}
                    className={`board-row${
                      key === selectedId
                        ? " selected"
                        : ""
                    }`}
                  >
                    <button
                      type="button"
                      className="board-name"
                      aria-pressed={key === selectedId}
                      onClick={() =>
                        setSelectedId(
                          key === selectedId
                            ? null
                            : key
                        )
                      }
                    >
                      <span
                        className={`status-dot ${status}`}
                      />

                      <span>
                        <strong>
                          {service.name}
                        </strong>

                        <small>{now} ms</small>
                      </span>
                    </button>

                    <div className="board-graphs">
                      {values && (
                        <Sparkline
                          values={values}
                          tone={status}
                        />
                      )}

                      <DayStrip
                        label={service.name}
                        days={buildDayStrip(
                          service,
                          allIncidents
                        )}
                      />
                    </div>

                    <button
                      type="button"
                      className="board-details"
                      onClick={() =>
                        onServiceDetails(service)
                      }
                    >
                      Details
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="scenario-bar">
            <span className="scenario-target">
              {selected
                ? `Try it on ${selected.name}`
                : "Select a service above"}
            </span>

            <button
              type="button"
              className="secondary-action"
              disabled={
                !selected ||
                busy ||
                selectedStatus === "offline"
              }
              onClick={() => void run("slow")}
            >
              Slow it down
            </button>

            <button
              type="button"
              className="secondary-action danger"
              disabled={
                !selected ||
                busy ||
                selectedStatus === "offline"
              }
              onClick={() => void run("outage")}
            >
              Take it offline
            </button>

            <button
              type="button"
              className="secondary-action"
              disabled={
                !selected ||
                busy ||
                selectedStatus === "online"
              }
              onClick={() => void run("recover")}
            >
              Recover
            </button>
          </div>
        </section>

        <div className="side-stack">
          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Active incidents</h3>
              </div>
            </div>

            <div className="incident-list">
              {incidents.length === 0 ? (
                <div className="empty-state">
                  No active incidents.
                </div>
              ) : (
                incidents
                  .slice(0, 5)
                  .map((incident) => (
                    <IncidentRow
                      key={incident.id}
                      incident={incident}
                      resolving={
                        resolvingIncidentId ===
                        incident.id
                      }
                      onDetails={onIncidentDetails}
                      onResolve={onResolveIncident}
                    />
                  ))
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <div>
                <h3>Live feed</h3>

                <p className="panel-note">
                  Spikes are simulated. Outages you
                  trigger are real in this demo.
                </p>
              </div>
            </div>

            <ul className="live-feed">
              {events.length === 0 ? (
                <li className="empty-state">
                  Waiting for activity…
                </li>
              ) : (
                events.map((event) => (
                  <li
                    key={event.id}
                    className={event.tone}
                  >
                    <time>
                      {formatTime(event.at)}
                    </time>

                    <span>{event.text}</span>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

export default OverviewPage;
