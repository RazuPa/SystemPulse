// ============================================================
// HELPERS
// ============================================================

export function isValidSeverity(
  value: unknown
): value is string {
  return (
    value === "critical" ||
    value === "high" ||
    value === "medium" ||
    value === "low" ||
    value === "info"
  );
}

export function isValidServiceStatus(
  value: unknown
): value is string {
  return (
    value === "online" ||
    value === "warning" ||
    value === "offline"
  );
}

