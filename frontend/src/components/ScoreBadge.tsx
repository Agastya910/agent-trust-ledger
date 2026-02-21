interface ScoreBadgeProps {
  score: number;
  size?: "sm" | "md" | "lg";
}

export default function ScoreBadge({ score, size = "md" }: ScoreBadgeProps) {
  const pct = Math.round(score * 100);

  let colorClasses: string;
  if (score >= 0.7) {
    colorClasses = "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
  } else if (score >= 0.4) {
    colorClasses = "bg-amber-500/15 text-amber-400 border-amber-500/30";
  } else {
    colorClasses = "bg-red-500/15 text-red-400 border-red-500/30";
  }

  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-2.5 py-1",
    lg: "text-base px-3 py-1.5",
  }[size];

  return (
    <span
      className={`inline-flex items-center rounded-full border font-mono font-semibold ${colorClasses} ${sizeClasses}`}
    >
      {pct}%
    </span>
  );
}
