import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type BadgeType = "tier" | "severity" | "status" | "risk" | "result" | "decision" | "execution" | "source";

const colorMap: Record<string, string> = {
  // Tier
  safety: "bg-destructive/15 text-destructive border-destructive/30",
  compliance: "bg-info/15 text-info border-info/30",
  // Severity
  critical: "bg-destructive/15 text-destructive border-destructive/30",
  high: "bg-warning/15 text-warning border-warning/30",
  medium: "bg-warning/15 text-warning border-warning/30",
  low: "bg-success/15 text-success border-success/30",
  // Status
  approved: "bg-success/15 text-success border-success/30",
  auto_approved: "bg-info/15 text-info border-info/30",
  rejected: "bg-destructive/15 text-destructive border-destructive/30",
  blocked: "bg-destructive/15 text-destructive border-destructive/30",
  pending_review: "bg-warning/15 text-warning border-warning/30",
  active: "bg-success/15 text-success border-success/30",
  inactive: "bg-muted text-muted-foreground border-border",
  draft: "bg-muted text-muted-foreground border-border",
  // Result
  pass: "bg-success/15 text-success border-success/30",
  fail: "bg-destructive/15 text-destructive border-destructive/30",
  warning: "bg-warning/15 text-warning border-warning/30",
  // Decision
  escalated: "bg-warning/15 text-warning border-warning/30",
  // Execution
  pending: "bg-warning/15 text-warning border-warning/30",
  executed: "bg-success/15 text-success border-success/30",
  rolled_back: "bg-destructive/15 text-destructive border-destructive/30",
  cancelled: "bg-muted text-muted-foreground border-border",
  // Source
  agent: "bg-primary/15 text-primary border-primary/30",
  manual: "bg-muted text-muted-foreground border-border",
};

const labelMap: Record<string, string> = {
  pending_review: "Pending",
  auto_approved: "Auto-Approved",
  rolled_back: "Rolled Back",
};

export function StatusBadge({
  value,
  className,
}: {
  value: string;
  type?: BadgeType;
  className?: string;
}) {
  const colors = colorMap[value] || "bg-muted text-muted-foreground border-border";
  const label = labelMap[value] || value.replace(/_/g, " ");

  return (
    <Badge
      variant="outline"
      className={cn("capitalize text-xs font-medium", colors, className)}
    >
      {label}
    </Badge>
  );
}
