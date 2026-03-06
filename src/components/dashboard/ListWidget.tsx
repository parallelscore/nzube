import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { TrustScoreGauge } from "@/components/TrustScoreGauge";
import { type DashboardData } from "@/hooks/useDashboardData";
import { type WidgetType } from "@/lib/dashboard-presets";
import { formatDistanceToNow, subDays } from "date-fns";
import { useNavigate } from "react-router-dom";
import { Eye } from "lucide-react";

interface Props {
  widgetType: WidgetType;
  data: DashboardData;
}

export function ListWidget({ widgetType, data }: Props) {
  const { changeRequests, filteredCRs, evaluations, policies, agents } = data;
  const navigate = useNavigate();

  switch (widgetType) {
    case "recent_activity":
      return (
        <Card className="bg-card border-border h-full flex flex-col">
          <CardHeader className="pb-2"><CardTitle className="text-foreground text-sm">Recent Activity</CardTitle></CardHeader>
          <CardContent className="flex-1 overflow-auto space-y-1">
            {changeRequests.slice(0, 10).map(cr => (
              <div key={cr.id} className="flex items-center justify-between py-2 border-b border-border last:border-0 cursor-pointer hover:bg-accent/30 rounded px-2 transition-colors" onClick={() => navigate("/changes")}>
                <div className="min-w-0 flex-1 mr-2">
                  <p className="text-sm font-medium text-foreground truncate">{cr.title}</p>
                  <p className="text-xs text-muted-foreground">{cr.resource_type} · {formatDistanceToNow(new Date(cr.created_at), { addSuffix: true })}</p>
                </div>
                <StatusBadge value={cr.status} />
              </div>
            ))}
            {changeRequests.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No activity yet</p>}
          </CardContent>
        </Card>
      );

    case "pending_reviews":
      const pending = filteredCRs.filter(cr => cr.status === "pending_review");
      return (
        <Card className="bg-card border-border h-full flex flex-col">
          <CardHeader className="pb-2"><CardTitle className="text-foreground text-sm">Pending Reviews — {pending.length}</CardTitle></CardHeader>
          <CardContent className="flex-1 overflow-auto space-y-1">
            {pending.slice(0, 10).map(cr => (
              <div key={cr.id} className="flex items-center justify-between py-2 px-2 rounded bg-secondary cursor-pointer hover:bg-accent/50 transition-colors" onClick={() => navigate("/changes")}>
                <div className="min-w-0 flex-1 mr-2">
                  <p className="text-sm font-medium text-foreground truncate">{cr.title}</p>
                  <p className="text-xs text-muted-foreground">{cr.source === "agent" ? cr.agent_name : "Manual"} · {formatDistanceToNow(new Date(cr.created_at), { addSuffix: true })}</p>
                </div>
                <StatusBadge value={cr.risk_level} />
              </div>
            ))}
            {pending.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">All clear!</p>}
          </CardContent>
        </Card>
      );

    case "agent_alerts": {
      const alertAgents = agents.filter(a => (a.trust_score ?? 50) < 40 || (a.total_violations >= 3 && a.last_active_at && a.last_active_at > subDays(new Date(), 1).toISOString()));
      return (
        <Card className="bg-card border-border h-full flex flex-col">
          <CardHeader className="pb-2"><CardTitle className="text-foreground text-sm">Agent Alerts — {alertAgents.length}</CardTitle></CardHeader>
          <CardContent className="flex-1 overflow-auto space-y-1">
            {alertAgents.map(a => (
              <div key={a.id} className="flex items-center justify-between p-2 rounded bg-secondary cursor-pointer hover:bg-accent/50 transition-colors" onClick={() => navigate("/agents")}>
                <div className="flex items-center gap-2">
                  <TrustScoreGauge score={a.trust_score ?? 50} size={32} />
                  <div>
                    <p className="text-sm font-medium text-foreground">{a.name}</p>
                    <p className="text-xs text-muted-foreground">{(a.trust_score ?? 50) < 40 ? "Low trust" : "High violations"}</p>
                  </div>
                </div>
                <span className="text-sm font-mono text-destructive">{a.trust_score ?? 50}</span>
              </div>
            ))}
            {alertAgents.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No alerts</p>}
          </CardContent>
        </Card>
      );
    }

    case "recent_policy_changes": {
      const sorted = [...policies].sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()).slice(0, 8);
      return (
        <Card className="bg-card border-border h-full flex flex-col">
          <CardHeader className="pb-2"><CardTitle className="text-foreground text-sm">Recent Policy Changes</CardTitle></CardHeader>
          <CardContent className="flex-1 overflow-auto space-y-1">
            {sorted.map(p => (
              <div key={p.id} className="flex items-center justify-between py-2 border-b border-border last:border-0 px-2">
                <div className="min-w-0 flex-1 mr-2">
                  <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.tier} · {formatDistanceToNow(new Date(p.updated_at), { addSuffix: true })}</p>
                </div>
                <StatusBadge value={p.status} />
              </div>
            ))}
            {sorted.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No policies</p>}
          </CardContent>
        </Card>
      );
    }

    case "top_violated_policies": {
      const failMap: Record<string, { name: string; count: number }> = {};
      evaluations.filter(e => e.result === "fail").forEach(e => {
        const name = e.policies?.name || "Unknown";
        if (!failMap[e.policy_id]) failMap[e.policy_id] = { name, count: 0 };
        failMap[e.policy_id].count++;
      });
      const ranked = Object.values(failMap).sort((a, b) => b.count - a.count).slice(0, 8);
      return (
        <Card className="bg-card border-border h-full flex flex-col">
          <CardHeader className="pb-2"><CardTitle className="text-foreground text-sm">Top Violated Policies</CardTitle></CardHeader>
          <CardContent className="flex-1 overflow-auto space-y-1">
            {ranked.map((p, i) => (
              <div key={i} className="flex items-center justify-between py-2 px-2 border-b border-border last:border-0">
                <p className="text-sm text-foreground truncate flex-1">{p.name}</p>
                <span className="text-sm font-mono text-destructive ml-2">{p.count}</span>
              </div>
            ))}
            {ranked.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No violations</p>}
          </CardContent>
        </Card>
      );
    }

    case "shadow_alerts": {
      const shadowCRs = filteredCRs.filter((cr: any) => cr.shadow_mode && cr.shadow_original_status);
      return (
        <Card className="bg-card border-border h-full flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-foreground text-sm flex items-center gap-2">
              <Eye className="h-4 w-4 text-amber-400" />
              Would Have Blocked — {shadowCRs.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto space-y-1">
            {shadowCRs.slice(0, 10).map(cr => (
              <div key={cr.id} className="flex items-center justify-between py-2 px-2 rounded bg-amber-500/10 border border-amber-500/20 cursor-pointer hover:bg-amber-500/20 transition-colors" onClick={() => navigate("/changes")}>
                <div className="min-w-0 flex-1 mr-2">
                  <p className="text-sm font-medium text-foreground truncate">{cr.title}</p>
                  <p className="text-xs text-muted-foreground">{cr.agent_name || "Manual"} · {formatDistanceToNow(new Date(cr.created_at), { addSuffix: true })}</p>
                </div>
                <span className="text-xs font-medium text-amber-400 whitespace-nowrap">
                  {(cr as any).shadow_original_status === "blocked" ? "BLOCKED" : "REVIEW"}
                </span>
              </div>
            ))}
            {shadowCRs.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No shadow alerts — all clear</p>}
          </CardContent>
        </Card>
      );
    }

    default:
      return <Card className="bg-card border-border h-full"><CardContent className="pt-6"><p className="text-sm text-muted-foreground">Unknown list</p></CardContent></Card>;
  }
}
