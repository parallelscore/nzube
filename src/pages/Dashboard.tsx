import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { GitPullRequest, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import type { Database } from "@/integrations/supabase/types";
import { formatDistanceToNow } from "date-fns";

type ChangeRequest = Database["public"]["Tables"]["change_requests"]["Row"];
type Policy = Database["public"]["Tables"]["policies"]["Row"];

export default function Dashboard() {
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const [crRes, polRes] = await Promise.all([
        supabase.from("change_requests").select("*").order("created_at", { ascending: false }),
        supabase.from("policies").select("*"),
      ]);
      setChangeRequests(crRes.data || []);
      setPolicies(polRes.data || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  const totalCRs = changeRequests.length;
  const autoApproved = changeRequests.filter(cr => cr.status === "auto_approved").length;
  const autoRate = totalCRs > 0 ? Math.round((autoApproved / totalCRs) * 100) : 0;
  const violations = changeRequests.filter(cr => cr.status === "blocked" || cr.status === "rejected").length;
  const reviewed = changeRequests.filter(cr => cr.reviewed_at);
  const avgReviewMs = reviewed.length > 0
    ? reviewed.reduce((sum, cr) => sum + (new Date(cr.reviewed_at!).getTime() - new Date(cr.created_at).getTime()), 0) / reviewed.length
    : 0;
  const avgReviewHours = Math.round(avgReviewMs / 3600000);

  const activePolicies = policies.filter(p => p.status === "active");
  const safetyCount = activePolicies.filter(p => p.tier === "safety").length;
  const complianceCount = activePolicies.filter(p => p.tier === "compliance").length;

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
    </div>
  );
}
