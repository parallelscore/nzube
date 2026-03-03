import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { type DashboardData } from "@/hooks/useDashboardData";
import { type WidgetType } from "@/lib/dashboard-presets";
import { useNavigate } from "react-router-dom";
import { differenceInDays } from "date-fns";
import { ShieldCheck, Zap, FileText, FlaskConical } from "lucide-react";

interface Props {
  widgetType: WidgetType;
  data: DashboardData;
}

export function SpecialWidget({ widgetType, data }: Props) {
  const navigate = useNavigate();
  const { policies, evaluations, filteredCRs } = data;

  switch (widgetType) {
    case "policy_health_score": {
      const active = policies.filter(p => p.status === "active");
      const totalEvals = evaluations.length;
      const passes = evaluations.filter(e => e.result === "pass").length;
      const rate = totalEvals > 0 ? Math.round((passes / totalEvals) * 100) : 100;
      const color = rate >= 90 ? "text-success" : rate >= 70 ? "text-warning" : "text-destructive";
      return (
        <Card className="bg-card border-border h-full flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-foreground text-sm flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" />Policy Health</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-center gap-2">
            <p className={`text-5xl font-bold ${color}`}>{rate}%</p>
            <p className="text-xs text-muted-foreground">{active.length} active policies · {totalEvals} evaluations</p>
            <div className="flex gap-4 mt-2 text-center">
              <div><p className="text-lg font-semibold text-foreground">{active.filter(p => p.tier === "safety").length}</p><p className="text-xs text-muted-foreground">Safety</p></div>
              <div><p className="text-lg font-semibold text-foreground">{active.filter(p => p.tier === "compliance").length}</p><p className="text-xs text-muted-foreground">Compliance</p></div>
            </div>
          </CardContent>
        </Card>
      );
    }

    case "compliance_summary": {
      const vDates = filteredCRs
        .filter(cr => cr.status === "blocked" || cr.status === "rejected")
        .map(cr => new Date(cr.created_at)).sort((a, b) => b.getTime() - a.getTime());
      const daysSince = vDates.length > 0 ? differenceInDays(new Date(), vDates[0]) : null;
      const safety = evaluations.filter(e => e.policies?.tier === "safety");
      const comp = evaluations.filter(e => e.policies?.tier === "compliance");
      const safetyRate = safety.length > 0 ? Math.round((safety.filter(e => e.result === "pass").length / safety.length) * 100) : 100;
      const compRate = comp.length > 0 ? Math.round((comp.filter(e => e.result === "pass").length / comp.length) * 100) : 100;
      return (
        <Card className="bg-card border-border h-full">
          <CardContent className="pt-6">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-2xl font-bold text-foreground">{daysSince !== null ? daysSince : "∞"}</p>
                <p className="text-xs text-muted-foreground">Days since violation</p>
              </div>
              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-2xl font-bold text-foreground">{safetyRate}%</p>
                <p className="text-xs text-muted-foreground">Safety adherence</p>
              </div>
              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-2xl font-bold text-foreground">{compRate}%</p>
                <p className="text-xs text-muted-foreground">Compliance adherence</p>
              </div>
            </div>
          </CardContent>
        </Card>
      );
    }

    case "quick_actions":
      return (
        <Card className="bg-card border-border h-full">
          <CardContent className="pt-6 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => navigate("/simulate")}>
              <FlaskConical className="h-3.5 w-3.5" /> Run Simulation
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => navigate("/policies")}>
              <ShieldCheck className="h-3.5 w-3.5" /> Create Policy
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => navigate("/reports")}>
              <FileText className="h-3.5 w-3.5" /> Generate Report
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => navigate("/changes")}>
              <Zap className="h-3.5 w-3.5" /> View Changes
            </Button>
          </CardContent>
        </Card>
      );

    default:
      return <Card className="bg-card border-border h-full"><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Unknown widget</p></CardContent></Card>;
  }
}
