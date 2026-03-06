import { TrendingUp, TrendingDown, DollarSign, Minus } from "lucide-react";
import { formatCents } from "@/lib/cost-estimator";

interface CostDiffDisplayProps {
  currentCost: number;
  proposedCost: number;
  diff: number;
  compact?: boolean;
}

export function CostDiffDisplay({ currentCost, proposedCost, diff, compact = false }: CostDiffDisplayProps) {
  const isIncrease = diff > 0;
  const isDecrease = diff < 0;
  const isNeutral = diff === 0;

  if (compact) {
    return (
      <div className={`flex items-center gap-1 text-sm font-medium ${
        isIncrease ? "text-warning" : isDecrease ? "text-success" : "text-muted-foreground"
      }`}>
        {isIncrease && <TrendingUp className="h-3.5 w-3.5" />}
        {isDecrease && <TrendingDown className="h-3.5 w-3.5" />}
        {isNeutral && <Minus className="h-3.5 w-3.5" />}
        {isIncrease ? "+" : ""}{formatCents(diff)}/mo
      </div>
    );
  }

  return (
    <div className={`rounded-lg border p-3 ${
      isIncrease
        ? "bg-warning/5 border-warning/20"
        : isDecrease
        ? "bg-success/5 border-success/20"
        : "bg-secondary border-border"
    }`}>
      <div className="flex items-center gap-2 mb-2">
        <DollarSign className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium text-foreground">Burn Rate Impact</span>
      </div>
      <div className="grid grid-cols-3 gap-3 text-center">
        <div>
          <p className="text-[10px] text-muted-foreground uppercase">Current</p>
          <p className="text-sm font-mono text-foreground">{formatCents(currentCost)}/mo</p>
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground uppercase">Proposed</p>
          <p className="text-sm font-mono text-foreground">{formatCents(proposedCost)}/mo</p>
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground uppercase">Diff</p>
          <p className={`text-sm font-mono font-bold ${
            isIncrease ? "text-warning" : isDecrease ? "text-success" : "text-muted-foreground"
          }`}>
            {isIncrease ? "+" : ""}{formatCents(diff)}
          </p>
        </div>
      </div>
    </div>
  );
}
