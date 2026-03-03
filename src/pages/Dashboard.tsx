import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useEnvironment } from "@/hooks/useEnvironment";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { EnvironmentBadge } from "@/components/EnvironmentBadge";
import { TrustScoreGauge } from "@/components/TrustScoreGauge";
import { GitPullRequest, CheckCircle, AlertTriangle, Clock, ShieldAlert, ShieldCheck, Bot, ArrowDown } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import type { Database } from "@/integrations/supabase/types";
import { formatDistanceToNow, differenceInDays, subDays } from "date-fns";

type ChangeRequest = Database["public"]["Tables"]["change_requests"]["Row"];
type Policy = Database["public"]["Tables"]["policies"]["Row"];
type PolicyEvaluation = Database["public"]["Tables"]["policy_evaluations"]["Row"] & {
  policies?: { tier: string } | null;
};

function ComplianceSummary({ changeRequests, evaluations }: { changeRequests: ChangeRequest[]; evaluations: PolicyEvaluation[] }) {
  const violationDates = changeRequests
    .filter(cr => cr.status === "blocked" || cr.status === "rejected")
    .map(cr => new Date(cr.created_at))
    .sort((a, b) => b.getTime() - a.getTime());
  const daysSinceViolation = violationDates.length > 0
    ? differenceInDays(new Date(), violationDates[0])
    : null;

  const safetyEvals = evaluations.filter(e => e.policies?.tier === "safety");
  const complianceEvals = evaluations.filter(e => e.policies?.tier === "compliance");
  const safetyRate = safetyEvals.length > 0
    ? Math.round((safetyEvals.filter(e => e.result === "pass").length / safetyEvals.length) * 100)
    : 100;
  const complianceRate = complianceEvals.length > 0
    ? Math.round((complianceEvals.filter(e => e.result === "pass").length / complianceEvals.length) * 100)
    : 100;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="text-center p-4 rounded-lg bg-secondary">
        <p className="text-3xl font-bold text-foreground">{daysSinceViolation !== null ? daysSinceViolation : "∞"}</p>
        <p className="text-xs text-muted-foreground mt-1">Days since last violation</p>
      </div>
      <div className="text-center p-4 rounded-lg bg-secondary">
        <p className="text-3xl font-bold text-foreground">{safetyRate}%</p>
        <p className="text-xs text-muted-foreground mt-1">Tier 1 (Safety) adherence</p>
      </div>
      <div className="text-center p-4 rounded-lg bg-secondary">
        <p className="text-3xl font-bold text-foreground">{complianceRate}%</p>
        <p className="text-xs text-muted-foreground mt-1">Tier 2 (Compliance) adherence</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [evaluations, setEvaluations] = useState<PolicyEvaluation[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const { selectedEnvironmentId } = useEnvironment();

  useEffect(() => {
    const fetchData = async () => {
      const [crRes, polRes, evalRes, agentRes] = await Promise.all([
        supabase.from("change_requests").select("*").order("created_at", { ascending: false }),
        supabase.from("policies").select("*"),
        supabase.from("policy_evaluations").select("*, policies(tier)"),
        supabase.from("agents").select("*"),
      ]);
      setChangeRequests(crRes.data || []);
      setPolicies(polRes.data || []);
      setEvaluations((evalRes.data as PolicyEvaluation[]) || []);
      setAgents(agentRes.data || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  // Filter by selected environment
  const filteredCRs = selectedEnvironmentId
    ? changeRequests.filter((cr) => (cr as any).environment_id === selectedEnvironmentId)
    : changeRequests;

  const totalCRs = filteredCRs.length;
  const autoApproved = filteredCRs.filter(cr => cr.status === "auto_approved").length;
  const autoRate = totalCRs > 0 ? Math.round((autoApproved / totalCRs) * 100) : 0;
  const violations = filteredCRs.filter(cr => cr.status === "blocked" || cr.status === "rejected").length;
  const reviewed = filteredCRs.filter(cr => cr.reviewed_at);
  const avgReviewMs = reviewed.length > 0
    ? reviewed.reduce((sum, cr) => sum + (new Date(cr.reviewed_at!).getTime() - new Date(cr.created_at).getTime()), 0) / reviewed.length
    : 0;
  const avgReviewHours = Math.round(avgReviewMs / 3600000);

  const activePolicies = policies.filter(p => p.status === "active");
  const safetyCount = activePolicies.filter(p => p.tier === "safety").length;
  const complianceCount = activePolicies.filter(p => p.tier === "compliance").length;

  const highRiskPending = filteredCRs.filter(
    cr => cr.risk_level === "high" && cr.status === "pending_review"
  );

  const pendingReview = filteredCRs.filter(cr => cr.status === "pending_review");

  const chartData = [
    { name: "Safety", count: safetyCount, color: "hsl(0, 84%, 60%)" },
    { name: "Compliance", count: complianceCount, color: "hsl(217, 91%, 60%)" },
  ];

  const stats = [
    { title: "Change Requests", value: totalCRs, icon: GitPullRequest, desc: "Last 30 days" },
    { title: "Auto-Approved Rate", value: `${autoRate}%`, icon: CheckCircle, desc: "Of all requests" },
    { title: "Violations Caught", value: violations, icon: AlertTriangle, desc: "Blocked + rejected" },
    { title: "Avg Review Time", value: `${avgReviewHours}h`, icon: Clock, desc: "Human-reviewed" },
  ];

  if (loading) {
    return <div className="text-muted-foreground animate-pulse-glow">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Platform governance overview</p>
      </div>

      {/* High-risk pending banner */}
      {highRiskPending.length > 0 && isAdmin && (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-destructive/15 border border-destructive/30">
          <ShieldAlert className="h-5 w-5 text-destructive shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground">
              {highRiskPending.length} high-risk change request{highRiskPending.length > 1 ? "s" : ""} require{highRiskPending.length === 1 ? "s" : ""} your review
            </p>
            <p className="text-xs text-muted-foreground">These requests have critical or high severity policy failures.</p>
          </div>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => navigate("/changes?status=pending_review&risk=high")}
          >
            Review Now
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.title} className="bg-card border-border">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{s.title}</p>
                  <p className="text-3xl font-bold text-foreground mt-1">{s.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{s.desc}</p>
                </div>
                <s.icon className="h-8 w-8 text-primary/50" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Awaiting Your Approval */}
        {isAdmin && pendingReview.length > 0 && (
          <Card className="bg-card border-border lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-foreground text-base flex items-center gap-2">
                <Clock className="h-4 w-4 text-warning" />
                Awaiting Your Approval — {pendingReview.length} Pending
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-60 overflow-auto">
              {pendingReview.slice(0, 8).map((cr) => {
                const chainId = (cr as any).approval_chain_id;
                const currentStep = (cr as any).current_approval_step;
                return (
                  <div
                    key={cr.id}
                    className="flex items-center justify-between py-2 px-3 rounded-lg bg-secondary cursor-pointer hover:bg-accent/50 transition-colors"
                    onClick={() => navigate("/changes")}
                  >
                    <div className="min-w-0 flex-1 mr-3">
                      <p className="text-sm font-medium text-foreground truncate">{cr.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {cr.source === "agent" ? cr.agent_name : "Manual"} · {cr.resource_type} · {formatDistanceToNow(new Date(cr.created_at), { addSuffix: true })}
                        {chainId && currentStep && (
                          <span className="ml-1 text-primary">· Step {currentStep}</span>
                        )}
                      </p>
                    </div>
                    <StatusBadge value={cr.risk_level} />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* Recent Activity */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-foreground text-base">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 max-h-96 overflow-auto">
            {changeRequests.slice(0, 10).map((cr) => (
              <div key={cr.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <div className="min-w-0 flex-1 mr-3">
                  <p className="text-sm font-medium text-foreground truncate">{cr.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {cr.resource_type} · {formatDistanceToNow(new Date(cr.created_at), { addSuffix: true })}
                  </p>
                </div>
                <StatusBadge value={cr.status} />
              </div>
            ))}
            {changeRequests.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">No change requests yet</p>
            )}
          </CardContent>
        </Card>

        {/* Policy Health */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-foreground text-base">Policy Health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 mb-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-foreground">{activePolicies.length}</p>
                <p className="text-xs text-muted-foreground">Active Policies</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-destructive">{safetyCount}</p>
                <p className="text-xs text-muted-foreground">Safety</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-info">{complianceCount}</p>
                <p className="text-xs text-muted-foreground">Compliance</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fill: "hsl(215, 20%, 55%)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "hsl(215, 20%, 55%)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(224, 71%, 6%)", border: "1px solid hsl(217, 33%, 16%)", borderRadius: 8, color: "hsl(213, 31%, 91%)" }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Agent Trust Alerts */}
      {(() => {
        const sevenDaysAgo = subDays(new Date(), 7).toISOString();
        const lowTrustAgents = agents.filter((a: any) => (a.trust_score ?? 50) < 40);
        const recentTrustChanges = agents.filter((a: any) => {
          const hist = a.trust_score_history || [];
          return hist.some((h: any) => h.timestamp > sevenDaysAgo && h.reason?.includes("trust"));
        });
        const highViolationAgents = agents.filter((a: any) => {
          // Check if agent has 3+ violations (rough proxy via total_violations and recent activity)
          return a.total_violations >= 3 && a.last_active_at && a.last_active_at > subDays(new Date(), 1).toISOString();
        });
        const alertAgents = [...new Map([...lowTrustAgents, ...highViolationAgents].map(a => [a.id, a])).values()];

        return alertAgents.length > 0 ? (
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground text-base flex items-center gap-2">
                <Bot className="h-4 w-4 text-warning" />
                Agent Alerts — {alertAgents.length} agent{alertAgents.length > 1 ? "s" : ""} need attention
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {alertAgents.map((a: any) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary cursor-pointer hover:bg-accent/50 transition-colors"
                  onClick={() => navigate("/agents")}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative w-10 h-10">
                      <TrustScoreGauge score={a.trust_score ?? 50} size={40} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{a.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(a.trust_score ?? 50) < 40 && "Trust score below threshold"}
                        {a.total_violations >= 3 && a.last_active_at > subDays(new Date(), 1).toISOString() && " · High recent violations"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <ArrowDown className="h-3 w-3 text-destructive" />
                    <span className="text-sm font-mono text-destructive">{a.trust_score ?? 50}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null;
      })()}

      {/* Compliance Summary */}
      <Card className="bg-card border-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-foreground text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Compliance Summary
          </CardTitle>
          <Button variant="outline" size="sm" onClick={() => navigate("/reports")}>
            Generate Report
          </Button>
        </CardHeader>
        <CardContent>
          <ComplianceSummary changeRequests={changeRequests} evaluations={evaluations} />
        </CardContent>
      </Card>
    </div>
  );
}
