interface ScoreBarProps {
  score: number;
  label?: string;
}

export default function ScoreBar({ score, label = "TraceRank" }: ScoreBarProps) {
  const pct = Math.round(score * 100);

  let barColor: string;
  if (score >= 0.7) {
    barColor = "bg-gradient-to-r from-emerald-500 to-emerald-400";
  } else if (score >= 0.4) {
    barColor = "bg-gradient-to-r from-amber-500 to-amber-400";
  } else {
    barColor = "bg-gradient-to-r from-red-500 to-red-400";
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-[var(--color-muted)]">{label}</span>
        <span className="font-mono font-semibold text-white">{pct}%</span>
      </div>
      <div className="h-3 w-full rounded-full bg-[var(--color-surface-lighter)] overflow-hidden">
        <div
          className={`h-full rounded-full ${barColor} transition-all duration-700 ease-out`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
