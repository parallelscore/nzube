import { useMemo } from "react";

interface TrustScoreGaugeProps {
  score: number;
  size?: number;
}

export function TrustScoreGauge({ score, size = 120 }: TrustScoreGaugeProps) {
  const { color, label } = useMemo(() => {
    if (score >= 80) return { color: "hsl(var(--success))", label: "Trusted" };
    if (score >= 40) return { color: "hsl(var(--warning))", label: "Standard" };
    return { color: "hsl(var(--destructive))", label: "Restricted" };
  }, [score]);

  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const center = size / 2;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="hsl(var(--secondary))"
          strokeWidth={8}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={8}
          strokeDasharray={circumference}
          strokeDashoffset={circumference - progress}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center" style={{ width: size, height: size }}>
        <span className="text-2xl font-bold text-foreground">{score}</span>
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</span>
      </div>
    </div>
  );
}
