import { useMemo } from "react";

import { CHART_COLORS } from "../constants/chartColors";

import {
  getIncidentDate,
  getResponseTime,
  normalizeServiceStatus,
  normalizeSeverity,
  parseUptime,
} from "../utils/dashboard";

import type {
  HistoryFilter,
  Incident,
  IncidentFilter,
  IncidentSeverity,
  Service,
  ServiceFilter,
} from "../types/dashboard";

export type DashboardMetricsInput = {
  services: Service[];
  incidents: Incident[];
  incidentHistory: Incident[];
  selectedService: Service | null;
  selectedIncident: Incident | null;
  serviceFilter: ServiceFilter;
  serviceSearch: string;
  incidentFilter: IncidentFilter;
  incidentSearch: string;
  historyFilter: HistoryFilter;
  historySearch: string;
};

/**
 * Derived dashboard data (counts, averages, filtered lists and chart series).
 * Pure computation from state, so App only has to render.
 */
export function useDashboardMetrics(
  params: DashboardMetricsInput
) {
  const {
    services,
    incidents,
    incidentHistory,
    selectedService,
    selectedIncident,
    serviceFilter,
    serviceSearch,
    incidentFilter,
    incidentSearch,
    historyFilter,
    historySearch,
  } = params;

  const onlineServices =
    useMemo(
      () =>
        services.filter(
          (service) =>
            normalizeServiceStatus(
              service.status
            ) ===
            "online"
        ).length,
      [
        services,
      ]
    );

  const warningServices =
    useMemo(
      () =>
        services.filter(
          (service) =>
            normalizeServiceStatus(
              service.status
            ) ===
            "warning"
        ).length,
      [
        services,
      ]
    );

  const offlineServices =
    useMemo(
      () =>
        services.filter(
          (service) =>
            normalizeServiceStatus(
              service.status
            ) ===
            "offline"
        ).length,
      [
        services,
      ]
    );

  const unknownServices =
    useMemo(
      () =>
        services.filter(
          (service) =>
            normalizeServiceStatus(
              service.status
            ) ===
            "unknown"
        ).length,
      [
        services,
      ]
    );

  const averageResponseTime =
    useMemo(() => {
      if (
        services.length ===
        0
      ) {
        return 0;
      }

      const total =
        services.reduce(
          (
            sum,
            service
          ) =>
            sum +
            getResponseTime(
              service
            ),
          0
        );

      return Math.round(
        total /
          services.length
      );
    }, [
      services,
    ]);

  const averageUptime =
    useMemo(() => {
      const values =
        services
          .map(
            (
              service
            ) =>
              parseUptime(
                service.uptime
              )
          )
          .filter(
            (
              value
            ): value is number =>
              value !==
              null
          );

      if (
        values.length ===
        0
      ) {
        return 0;
      }

      return (
        values.reduce(
          (
            total,
            value
          ) =>
            total +
            value,
          0
        ) /
        values.length
      );
    }, [
      services,
    ]);

  const availability =
    useMemo(() => {
      if (
        services.length ===
        0
      ) {
        return 0;
      }

      return Math.round(
        (onlineServices /
          services.length) *
          100
      );
    }, [
      onlineServices,
      services.length,
    ]);

  const criticalIncidents =
    useMemo(
      () =>
        incidents.filter(
          (incident) =>
            normalizeSeverity(
              incident.severity
            ) ===
            "critical"
        ).length,
      [
        incidents,
      ]
    );

  const highIncidents =
    useMemo(
      () =>
        incidents.filter(
          (incident) =>
            normalizeSeverity(
              incident.severity
            ) ===
            "high"
        ).length,
      [
        incidents,
      ]
    );

  const affectedServices =
    useMemo(() => {
      const names =
        incidents
          .map(
            (
              incident
            ) =>
              incident.service ??
              incident.serviceName
          )
          .filter(
            (
              value
            ): value is string =>
              Boolean(
                value
              )
          );

      return new Set(
        names
      ).size;
    }, [
      incidents,
    ]);

  const resolvedCount =
    useMemo(
      () =>
        incidentHistory.filter(
          (incident) =>
            incident.status ===
            "resolved"
        ).length,
      [
        incidentHistory,
      ]
    );

  const sortedIncidents =
    useMemo(
      () =>
        [
          ...incidents,
        ].sort(
          (
            a,
            b
          ) =>
            getIncidentDate(
              b
            ) -
            getIncidentDate(
              a
            )
        ),
      [
        incidents,
      ]
    );

  const selectedServiceIncidents =
    useMemo(() => {
      if (
        !selectedService
      ) {
        return [];
      }

      return incidentHistory.filter(
        (incident) =>
          (
            incident.service ??
            incident.serviceName
          ) ===
          selectedService.name
      );
    }, [
      selectedService,
      incidentHistory,
    ]);

  const selectedServiceActiveCount =
    useMemo(
      () =>
        selectedServiceIncidents.filter(
          (incident) =>
            incident.status ===
            "active"
        ).length,
      [
        selectedServiceIncidents,
      ]
    );

  const selectedServiceResolvedCount =
    useMemo(
      () =>
        selectedServiceIncidents.filter(
          (incident) =>
            incident.status ===
            "resolved"
        ).length,
      [
        selectedServiceIncidents,
      ]
    );

  const selectedIncidentService =
    useMemo(() => {
      if (
        !selectedIncident
      ) {
        return null;
      }

      const serviceName =
        selectedIncident.service ??
        selectedIncident.serviceName;

      if (
        !serviceName
      ) {
        return null;
      }

      return (
        services.find(
          (service) =>
            service.name ===
            serviceName
        ) ?? null
      );
    }, [
      selectedIncident,
      services,
    ]);

  const filteredServices =
    useMemo(() => {
      const search =
        serviceSearch
          .trim()
          .toLowerCase();

      return services.filter(
        (service) => {
          const status =
            normalizeServiceStatus(
              service.status
            );

          return (
            (
              serviceFilter ===
                "all" ||
              status ===
                serviceFilter
            ) &&
            (
              search.length ===
                0 ||
              service.name
                .toLowerCase()
                .includes(
                  search
                )
            )
          );
        }
      );
    }, [
      services,
      serviceFilter,
      serviceSearch,
    ]);

  const filteredIncidents =
    useMemo(() => {
      const search =
        incidentSearch
          .trim()
          .toLowerCase();

      return sortedIncidents.filter(
        (incident) => {
          const severity =
            normalizeSeverity(
              incident.severity
            );

          const title =
            incident.title ??
            "";

          const service =
            incident.service ??
            "";

          return (
            (
              incidentFilter ===
                "all" ||
              severity ===
                incidentFilter
            ) &&
            (
              search.length ===
                0 ||
              title
                .toLowerCase()
                .includes(
                  search
                ) ||
              service
                .toLowerCase()
                .includes(
                  search
                )
            )
          );
        }
      );
    }, [
      sortedIncidents,
      incidentFilter,
      incidentSearch,
    ]);

  const filteredHistory =
    useMemo(() => {
      const search =
        historySearch
          .trim()
          .toLowerCase();

      return incidentHistory.filter(
        (incident) => {
          const title =
            incident.title ??
            "";

          const service =
            incident.service ??
            "";

          return (
            (
              historyFilter ===
                "all" ||
              incident.status ===
                historyFilter
            ) &&
            (
              search.length ===
                0 ||
              title
                .toLowerCase()
                .includes(
                  search
                ) ||
              service
                .toLowerCase()
                .includes(
                  search
                )
            )
          );
        }
      );
    }, [
      incidentHistory,
      historyFilter,
      historySearch,
    ]);

  const serviceHealthData =
    useMemo(
      () =>
        [
          {
            name:
              "Online",
            value:
              onlineServices,
            color:
              CHART_COLORS.online,
          },

          {
            name:
              "Warning",
            value:
              warningServices,
            color:
              CHART_COLORS.warning,
          },

          {
            name:
              "Offline",
            value:
              offlineServices,
            color:
              CHART_COLORS.offline,
          },

          {
            name:
              "Unknown",
            value:
              unknownServices,
            color:
              CHART_COLORS.unknown,
          },
        ].filter(
          (item) =>
            item.value >
            0
        ),
      [
        onlineServices,
        warningServices,
        offlineServices,
        unknownServices,
      ]
    );

  const responseTimeData =
    useMemo(
      () =>
        [
          ...services,
        ]
          .sort(
            (
              a,
              b
            ) =>
              getResponseTime(
                b
              ) -
              getResponseTime(
                a
              )
          )
          .map(
            (
              service
            ) => ({
              name:
                service.name,

              responseTime:
                getResponseTime(
                  service
                ),
            })
          ),
      [
        services,
      ]
    );

  const severityData =
    useMemo(() => {
      const counters: Record<
        IncidentSeverity,
        number
      > = {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        info: 0,
        unknown: 0,
      };

      incidentHistory.forEach(
        (incident) => {
          counters[
            normalizeSeverity(
              incident.severity
            )
          ] += 1;
        }
      );

      return [
        {
          name:
            "Critical",

          count:
            counters.critical,

          color:
            CHART_COLORS.critical,
        },

        {
          name:
            "High",

          count:
            counters.high,

          color:
            CHART_COLORS.high,
        },

        {
          name:
            "Medium",

          count:
            counters.medium,

          color:
            CHART_COLORS.medium,
        },

        {
          name:
            "Low",

          count:
            counters.low,

          color:
            CHART_COLORS.low,
        },

        {
          name:
            "Info",

          count:
            counters.info,

          color:
            CHART_COLORS.info,
        },
      ].filter(
        (item) =>
          item.count >
          0
      );
    }, [
      incidentHistory,
    ]);

  const incidentStatusData =
    useMemo(
      () =>
        [
          {
            name:
              "Active",

            value:
              incidents.length,

            color:
              CHART_COLORS.active,
          },

          {
            name:
              "Resolved",

            value:
              resolvedCount,

            color:
              CHART_COLORS.resolved,
          },
        ].filter(
          (item) =>
            item.value >
            0
        ),
      [
        incidents.length,
        resolvedCount,
      ]
    );

  return {
    onlineServices,
    warningServices,
    offlineServices,
    unknownServices,
    averageResponseTime,
    averageUptime,
    availability,
    criticalIncidents,
    highIncidents,
    affectedServices,
    resolvedCount,
    sortedIncidents,
    selectedServiceIncidents,
    selectedServiceActiveCount,
    selectedServiceResolvedCount,
    selectedIncidentService,
    filteredServices,
    filteredIncidents,
    filteredHistory,
    serviceHealthData,
    responseTimeData,
    severityData,
    incidentStatusData,
  };
}
