type SparklineProps = {
  values: number[];
  tone: "online" | "warning" | "offline" | "unknown";
};

const W = 120;
const H = 28;

function Sparkline({ values, tone }: SparklineProps) {
  // Fixed band around the mean so small swings stay visible,
  // while drops to 0 (offline) still reach the baseline.
  const live = values.filter((v) => v > 0);
  const mean =
    live.reduce((a, b) => a + b, 0) /
    Math.max(live.length, 1);

  const hi = Math.max(...values, mean * 1.6, 1);
  const lo = Math.min(...values, mean * 0.4);
  const range = Math.max(hi - lo, 1);

  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * W;
      const y = H - 2 - ((v - lo) / range) * (H - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      className={`sparkline ${tone}`}
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <polyline points={points} />
    </svg>
  );
}

export default Sparkline;
