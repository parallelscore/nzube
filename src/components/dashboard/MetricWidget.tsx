import { Card, CardContent } from "@/components/ui/card";
import { type DashboardData } from "@/hooks/useDashboardData";
import { type WidgetType } from "@/lib/dashboard-presets";
import { differenceInDays, subDays } from "date-fns";
import { GitPullRequest, CheckCircle, AlertTriangle, Clock, Shield, ShieldCheck, Bot, Hourglass } from "lucide-react";

interface Props {
  widgetType: WidgetType;
  data: DashboardData;
}

export function MetricWidget({ widgetType, data }: Props) {
  const { filteredCRs, policies, evaluations, agents } = data;
  const totalCRs = filteredCRs.length;

  const compute = (): { value: string | number; label: string; icon: React.ElementType } => {
    switch (widgetType) {
      case "total_change_requests":
        return { value: totalCRs, label: "Change Requests", icon: GitPullRequest };
      case "auto_approval_rate": {
        const auto = filteredCRs.filter(cr => cr.status === "auto_approved").length;
        const rate = totalCRs > 0 ? Math.round((auto / totalCRs) * 100) : 0;
        return { value: `${rate}%`, label: "Auto-Approval Rate", icon: CheckCircle };
      }
      case "policy_violations_caught": {
        const v = filteredCRs.filter(cr => cr.status === "blocked" || cr.status === "rejected").length;
        return { value: v, label: "Violations Caught", icon: AlertTriangle };
      }
      case "avg_review_time": {
        const reviewed = filteredCRs.filter(cr => cr.reviewed_at);
        const avgMs = reviewed.length > 0
          ? reviewed.reduce((sum, cr) => sum + (new Date(cr.reviewed_at!).getTime() - new Date(cr.created_at).getTime()), 0) / reviewed.length
          : 0;
        return { value: `${Math.round(avgMs / 3600000)}h`, label: "Avg Review Time", icon: Clock };
      }
      case "days_since_critical_violation": {
        const vDates = filteredCRs
          .filter(cr => cr.status === "blocked" || cr.status === "rejected")
          .map(cr => new Date(cr.created_at))
          .sort((a, b) => b.getTime() - a.getTime());
        const days = vDates.length > 0 ? differenceInDays(new Date(), vDates[0]) : "∞";
        return { value: days, label: "Days Since Violation", icon: Shield };
      }
      case "active_agents_count": {
        const active = agents.filter(a => a.status === "active").length;
        return { value: active, label: "Active Agents", icon: Bot };
      }
      case "safety_adherence_rate": {
        const safety = evaluations.filter(e => e.policies?.tier === "safety");
        const rate = safety.length > 0 ? Math.round((safety.filter(e => e.result === "pass").length / safety.length) * 100) : 100;
        return { value: `${rate}%`, label: "Safety Adherence", icon: ShieldCheck };
      }
      case "compliance_adherence_rate": {
        const comp = evaluations.filter(e => e.policies?.tier === "compliance");
        const rate = comp.length > 0 ? Math.round((comp.filter(e => e.result === "pass").length / comp.length) * 100) : 100;
        return { value: `${rate}%`, label: "Compliance Adherence", icon: ShieldCheck };
      }
      case "pending_approvals_count": {
        const pending = filteredCRs.filter(cr => cr.status === "pending_review").length;
        return { value: pending, label: "Pending Approvals", icon: Hourglass };
      }
      default:
        return { value: "—", label: "Unknown", icon: GitPullRequest };
    }
  };

  const { value, label, icon: Icon } = compute();

  return (
    <Card className="bg-card border-border h-full">
      <CardContent className="pt-6 h-full flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-3xl font-bold text-foreground mt-1">{value}</p>
        </div>
        <Icon className="h-8 w-8 text-primary/50 shrink-0" />
      </CardContent>
    </Card>
  );
}
