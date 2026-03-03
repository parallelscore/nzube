import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from "recharts";
import { format, startOfWeek, eachWeekOfInterval, subWeeks } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

type ChangeRequest = Database["public"]["Tables"]["change_requests"]["Row"];
type PolicyEvaluation = Database["public"]["Tables"]["policy_evaluations"]["Row"] & {
  policies?: { name: string } | null;
};

const STATUS_COLORS: Record<string, string> = {
  approved: "hsl(142, 71%, 45%)",
  auto_approved: "hsl(217, 91%, 60%)",
  pending_review: "hsl(45, 93%, 47%)",
  rejected: "hsl(0, 84%, 60%)",
  blocked: "hsl(0, 72%, 51%)",
};

const tooltipStyle = {
  backgroundColor: "hsl(224, 71%, 6%)",
  border: "1px solid hsl(217, 33%, 16%)",
  borderRadius: 8,
  color: "hsl(213, 31%, 91%)",
};

export default function Reports() {
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [evaluations, setEvaluations] = useState<PolicyEvaluation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const [crRes, evalRes] = await Promise.all([
        supabase.from("change_requests").select("*").order("created_at", { ascending: false }),
        supabase.from("policy_evaluations").select("*, policies(name)"),
      ]);
      setChangeRequests(crRes.data || []);
      setEvaluations((evalRes.data as PolicyEvaluation[]) || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  // Weekly summary data
  const weeklyData = useMemo(() => {
    if (changeRequests.length === 0) return [];
    const now = new Date();
    const weeks = eachWeekOfInterval({ start: subWeeks(now, 7), end: now }, { weekStartsOn: 1 });

    return weeks.map((weekStart) => {
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      const inWeek = changeRequests.filter(cr => {
        const d = new Date(cr.created_at);
        return d >= weekStart && d < weekEnd;
      });
      return {
        week: format(weekStart, "MMM d"),
        approved: inWeek.filter(cr => cr.status === "approved" || cr.status === "auto_approved").length,
        pending: inWeek.filter(cr => cr.status === "pending_review").length,
        rejected: inWeek.filter(cr => cr.status === "rejected" || cr.status === "blocked").length,
      };
    });
  }, [changeRequests]);

  // Policy effectiveness
  const policyEffectiveness = useMemo(() => {
    const counts: Record<string, { name: string; failures: number; total: number }> = {};
    evaluations.forEach(ev => {
      const name = ev.policies?.name || ev.policy_id.slice(0, 8);
      if (!counts[ev.policy_id]) counts[ev.policy_id] = { name, failures: 0, total: 0 };
      counts[ev.policy_id].total++;
      if (ev.result === "fail") counts[ev.policy_id].failures++;
    });
    return Object.values(counts)
      .sort((a, b) => b.failures - a.failures)
      .slice(0, 10);
  }, [evaluations]);

  // Agent performance
  const agentPerformance = useMemo(() => {
    const counts: Record<string, { name: string; total: number; flagged: number }> = {};
    changeRequests.filter(cr => cr.source === "agent" && cr.agent_name).forEach(cr => {
      const name = cr.agent_name!;
      if (!counts[name]) counts[name] = { name, total: 0, flagged: 0 };
      counts[name].total++;
      if (cr.status === "pending_review" || cr.status === "blocked" || cr.status === "rejected") {
        counts[name].flagged++;
      }
    });
    return Object.values(counts).sort((a, b) => b.flagged - a.flagged);
  }, [changeRequests]);

  if (loading) {
    return <div className="text-muted-foreground animate-pulse-glow">Loading reports...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Reports</h1>
        <p className="text-sm text-muted-foreground">Compliance analytics and governance insights</p>
      </div>

      <Tabs defaultValue="weekly" className="space-y-4">
        <TabsList className="bg-secondary">
          <TabsTrigger value="weekly">Weekly Summary</TabsTrigger>
          <TabsTrigger value="policies">Policy Effectiveness</TabsTrigger>
          <TabsTrigger value="agents">Agent Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="weekly">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-base text-foreground">Changes by Status per Week</CardTitle>
            </CardHeader>
            <CardContent>
              {weeklyData.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-12">No data yet</p>
              ) : (
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={weeklyData}>
                    <XAxis dataKey="week" tick={{ fill: "hsl(215, 20%, 55%)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "hsl(215, 20%, 55%)", fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="approved" stackId="a" fill="hsl(142, 71%, 45%)" name="Approved" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="pending" stackId="a" fill="hsl(45, 93%, 47%)" name="Pending" />
                    <Bar dataKey="rejected" stackId="a" fill="hsl(0, 84%, 60%)" name="Rejected" radius={[4, 4, 0, 0]} />
                    <Legend wrapperStyle={{ color: "hsl(215, 20%, 65%)" }} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="policies">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-base text-foreground">Top Policies by Violations Caught</CardTitle>
            </CardHeader>
            <CardContent>
              {policyEffectiveness.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-12">No evaluation data yet</p>
              ) : (
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={policyEffectiveness} layout="vertical">
                    <XAxis type="number" tick={{ fill: "hsl(215, 20%, 55%)", fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <YAxis dataKey="name" type="category" tick={{ fill: "hsl(215, 20%, 55%)", fontSize: 10 }} width={180} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="failures" fill="hsl(0, 84%, 60%)" name="Failures" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="total" fill="hsl(217, 91%, 60%)" name="Total Evals" radius={[0, 4, 4, 0]} />
                    <Legend wrapperStyle={{ color: "hsl(215, 20%, 65%)" }} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="agents">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-base text-foreground">Agent Performance — Reviews Triggered</CardTitle>
            </CardHeader>
            <CardContent>
              {agentPerformance.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-12">No agent data yet</p>
              ) : (
                <div className="space-y-3">
                  {agentPerformance.map((agent) => {
                    const flagRate = agent.total > 0 ? Math.round((agent.flagged / agent.total) * 100) : 0;
                    return (
                      <div key={agent.name} className="flex items-center gap-4 p-3 rounded-lg bg-secondary">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground font-mono">{agent.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {agent.total} total · {agent.flagged} flagged · {flagRate}% flag rate
                          </p>
                        </div>
                        <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${flagRate}%`,
                              backgroundColor: flagRate > 50 ? "hsl(0, 84%, 60%)" : flagRate > 25 ? "hsl(45, 93%, 47%)" : "hsl(142, 71%, 45%)",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
