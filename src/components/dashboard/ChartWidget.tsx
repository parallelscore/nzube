import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type DashboardData } from "@/hooks/useDashboardData";
import { type WidgetType } from "@/lib/dashboard-presets";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  LineChart, Line, PieChart, Pie, AreaChart, Area,
} from "recharts";
import { format, subDays, startOfDay } from "date-fns";

interface Props {
  widgetType: WidgetType;
  data: DashboardData;
}

const COLORS = {
  approved: "hsl(142, 76%, 36%)",
  blocked: "hsl(0, 84%, 60%)",
  pending: "hsl(38, 92%, 50%)",
  auto: "hsl(217, 91%, 60%)",
  pass: "hsl(142, 76%, 36%)",
  fail: "hsl(0, 84%, 60%)",
  warning: "hsl(38, 92%, 50%)",
  low: "hsl(142, 76%, 36%)",
  medium: "hsl(38, 92%, 50%)",
  high: "hsl(0, 84%, 60%)",
};

const tooltipStyle = {
  backgroundColor: "hsl(224, 71%, 6%)",
  border: "1px solid hsl(217, 33%, 16%)",
  borderRadius: 8,
  color: "hsl(213, 31%, 91%)",
};

const tickStyle = { fill: "hsl(215, 20%, 55%)", fontSize: 11 };

export function ChartWidget({ widgetType, data }: Props) {
  const { filteredCRs, evaluations, agents } = data;

  const renderChart = () => {
    switch (widgetType) {
      case "changes_over_time": {
        const days = 14;
        const buckets = Array.from({ length: days }, (_, i) => {
          const d = startOfDay(subDays(new Date(), days - 1 - i));
          const dayStr = format(d, "MMM d");
          const dayCRs = filteredCRs.filter(cr => startOfDay(new Date(cr.created_at)).getTime() === d.getTime());
          return {
            date: dayStr,
            approved: dayCRs.filter(cr => cr.status === "approved" || cr.status === "auto_approved").length,
            blocked: dayCRs.filter(cr => cr.status === "blocked" || cr.status === "rejected").length,
            pending: dayCRs.filter(cr => cr.status === "pending_review").length,
          };
        });
        return (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={buckets}>
              <XAxis dataKey="date" tick={tickStyle} axisLine={false} tickLine={false} />
              <YAxis tick={tickStyle} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="approved" stroke={COLORS.approved} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="blocked" stroke={COLORS.blocked} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="pending" stroke={COLORS.pending} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        );
      }
      case "policy_violations_by_type": {
        const failMap: Record<string, number> = {};
        evaluations.filter(e => e.result === "fail").forEach(e => {
          const name = e.policies?.name || "Unknown";
          failMap[name] = (failMap[name] || 0) + 1;
        });
        const chartData = Object.entries(failMap)
          .map(([name, count]) => ({ name: name.length > 20 ? name.slice(0, 18) + "…" : name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8);
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical">
              <XAxis type="number" tick={tickStyle} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={tickStyle} axisLine={false} tickLine={false} width={120} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" fill={COLORS.fail} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );
      }
      case "agent_performance_comparison": {
        const chartData = agents.map(a => ({
          name: a.name.length > 12 ? a.name.slice(0, 10) + "…" : a.name,
          rate: a.total_requests > 0 ? Math.round((a.total_approved / a.total_requests) * 100) : 0,
        })).slice(0, 8);
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={tickStyle} axisLine={false} tickLine={false} />
              <YAxis tick={tickStyle} axisLine={false} tickLine={false} domain={[0, 100]} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => `${v}%`} />
              <Bar dataKey="rate" fill="hsl(239, 84%, 67%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );
      }
      case "risk_distribution": {
        const riskData = [
          { name: "Low", value: filteredCRs.filter(cr => cr.risk_level === "low").length, fill: COLORS.low },
          { name: "Medium", value: filteredCRs.filter(cr => cr.risk_level === "medium").length, fill: COLORS.medium },
          { name: "High", value: filteredCRs.filter(cr => cr.risk_level === "high").length, fill: COLORS.high },
        ];
        return (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={riskData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius="70%" innerRadius="45%" paddingAngle={3}>
                {riskData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        );
      }
      case "evaluation_outcomes_trend": {
        const days = 14;
        const buckets = Array.from({ length: days }, (_, i) => {
          const d = startOfDay(subDays(new Date(), days - 1 - i));
          const dayStr = format(d, "MMM d");
          const dayEvals = evaluations.filter(e => startOfDay(new Date(e.evaluated_at)).getTime() === d.getTime());
          return {
            date: dayStr,
            pass: dayEvals.filter(e => e.result === "pass").length,
            fail: dayEvals.filter(e => e.result === "fail").length,
            warning: dayEvals.filter(e => e.result === "warning").length,
          };
        });
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={buckets}>
              <XAxis dataKey="date" tick={tickStyle} axisLine={false} tickLine={false} />
              <YAxis tick={tickStyle} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="pass" stackId="1" fill={COLORS.pass} stroke={COLORS.pass} fillOpacity={0.6} />
              <Area type="monotone" dataKey="warning" stackId="1" fill={COLORS.warning} stroke={COLORS.warning} fillOpacity={0.6} />
              <Area type="monotone" dataKey="fail" stackId="1" fill={COLORS.fail} stroke={COLORS.fail} fillOpacity={0.6} />
            </AreaChart>
          </ResponsiveContainer>
        );
      }
      default:
        return <p className="text-muted-foreground text-sm text-center py-8">Unknown chart</p>;
    }
  };

  const titles: Record<string, string> = {
    changes_over_time: "Changes Over Time",
    policy_violations_by_type: "Violations by Policy",
    agent_performance_comparison: "Agent Performance",
    risk_distribution: "Risk Distribution",
    evaluation_outcomes_trend: "Evaluation Trends",
  };

  return (
    <Card className="bg-card border-border h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-foreground text-sm">{titles[widgetType] || widgetType}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 min-h-0 pb-4">
        <div className="h-full min-h-[150px]">
          {renderChart()}
        </div>
      </CardContent>
    </Card>
  );
}
