import type { StripDay } from "../utils/dayStrip";

type DayStripProps = {
  days: StripDay[];
  label: string;
};

const LEVEL_TEXT: Record<StripDay["level"], string> = {
  ok: "no incidents",
  warning: "degraded",
  offline: "down",
};

function DayStrip({ days, label }: DayStripProps) {
  return (
    <div
      className="day-strip"
      role="img"
      aria-label={`${label}: last ${days.length} days. ${
        days.filter((d) => d.level !== "ok").length
      } days with incidents.`}
    >
      {days.map((day) => (
        <span
          key={day.date}
          className={`day-strip-bar ${day.level}`}
          title={`${new Date(day.date).toLocaleDateString(
            undefined,
            { month: "short", day: "numeric" }
          )}: ${LEVEL_TEXT[day.level]}${
            day.incidents > 0
              ? ` (${day.incidents} incident${
                  day.incidents === 1 ? "" : "s"
                })`
              : ""
          }`}
        />
      ))}
    </div>
  );
}

export default DayStrip;
