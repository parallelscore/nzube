import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Play, RotateCcw, TrendingUp, ShieldAlert, CheckCircle } from "lucide-react";
import { estimateMonthlyCost, formatCents } from "@/lib/cost-estimator";

interface AgentBudget {
  name: string;
  dailyBudgetCents: number;
  usedTodayCents: number;
}

interface ResourceRequest {
  label: string;
  resourceType: string;
  config: Record<string, unknown>;
  description: string;
}

const AGENT: AgentBudget = {
  name: "cost-optimizer-bot",
  dailyBudgetCents: 10000, // $100/day
  usedTodayCents: 7500, // $75 already spent
};

const REQUESTS: ResourceRequest[] = [
  {
    label: "Small — t3.medium EC2",
    resourceType: "ec2_instance",
    config: { instance_type: "t3.medium", tags: { environment: "staging" } },
    description: "Low-cost dev instance. Should fit within remaining budget.",
  },
  {
    label: "Medium — r5.xlarge RDS",
    resourceType: "rds_instance",
    config: { instance_class: "db.r5.xlarge", encrypted: true, multi_az: true, tags: { environment: "production" } },
    description: "Memory-optimized database. Daily cost will push past the budget ceiling.",
  },
  {
    label: "Large — m5.4xlarge GPU Cluster",
    resourceType: "ec2_instance",
    config: { instance_type: "m5.4xlarge", count: 3, tags: { environment: "production" } },
    description: "Expensive ML training cluster. Far exceeds the daily allowance.",
  },
];

interface EvalResult {
  request: ResourceRequest;
  monthlyCost: number;
  dailyCost: number;
  newTotal: number;
  overBudget: boolean;
  overageAmount: number;
}

export function CostGuardrailDemo() {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [result, setResult] = useState<EvalResult | null>(null);

  const evaluate = () => {
    if (selectedIdx === null) return;
    const request = REQUESTS[selectedIdx];
    const monthlyCost = estimateMonthlyCost(request.resourceType, request.config);
    const multiplier = (request.config.count as number) || 1;
    const totalMonthlyCost = monthlyCost * multiplier;
    const dailyCost = Math.ceil(totalMonthlyCost / 30);
    const newTotal = AGENT.usedTodayCents + dailyCost;
    const overBudget = newTotal > AGENT.dailyBudgetCents;
    const overageAmount = overBudget ? newTotal - AGENT.dailyBudgetCents : 0;

    setResult({ request, monthlyCost: totalMonthlyCost, dailyCost, newTotal, overBudget, overageAmount });
  };

  const reset = () => {
    setSelectedIdx(null);
    setResult(null);
  };

  const budgetPct = (AGENT.usedTodayCents / AGENT.dailyBudgetCents) * 100;
  const projectedPct = result ? Math.min((result.newTotal / AGENT.dailyBudgetCents) * 100, 150) : budgetPct;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Agent <code className="font-mono text-foreground">{AGENT.name}</code> has a {formatCents(AGENT.dailyBudgetCents)}/day budget 
        with {formatCents(AGENT.usedTodayCents)} already spent. See how financial guardrails prevent cost overruns.
      </p>

      {/* Budget bar */}
      <Card className="bg-card border-border">
        <CardContent className="pt-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Daily Budget Usage</span>
            <span className="font-mono text-foreground">{formatCents(result ? result.newTotal : AGENT.usedTodayCents)} / {formatCents(AGENT.dailyBudgetCents)}</span>
          </div>
          <div className="h-4 bg-secondary rounded-full overflow-hidden relative">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: `${Math.min(projectedPct, 100)}%`,
                background: projectedPct > 100 ? "hsl(var(--destructive))" : projectedPct > 75 ? "hsl(var(--warning, 45 93% 47%))" : "hsl(var(--primary))",
              }}
            />
            {projectedPct > 100 && (
              <div className="absolute right-0 top-0 h-full flex items-center pr-2">
                <span className="text-[10px] font-bold text-destructive">OVER</span>
              </div>
            )}
            {/* Budget line marker */}
            <div className="absolute top-0 h-full border-r-2 border-foreground/30" style={{ left: "100%" }} />
          </div>
          <div className="flex items-center gap-4 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary" /> Current spend</span>
            {result && <span className="flex items-center gap-1"><span className={`w-2 h-2 rounded-full ${result.overBudget ? "bg-destructive" : "bg-primary"}`} /> + Proposed</span>}
          </div>
        </CardContent>
      </Card>

      {/* Resource selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {REQUESTS.map((req, i) => {
          const cost = estimateMonthlyCost(req.resourceType, req.config) * ((req.config.count as number) || 1);
          const daily = Math.ceil(cost / 30);
          const isSelected = selectedIdx === i;
          return (
            <Card
              key={i}
              className={`cursor-pointer transition-all border-2 ${isSelected ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}
              onClick={() => { if (!result) setSelectedIdx(i); }}
            >
              <CardContent className="pt-5 space-y-2">
                <p className="text-sm font-semibold text-foreground">{req.label}</p>
                <p className="text-xs text-muted-foreground">{req.description}</p>
                <div className="flex gap-2">
                  <Badge variant="outline" className="text-[10px]"><DollarSign className="h-3 w-3 mr-0.5" />{formatCents(cost)}/mo</Badge>
                  <Badge variant="outline" className="text-[10px]">~{formatCents(daily)}/day</Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!result ? (
        <Button onClick={evaluate} disabled={selectedIdx === null} className="gap-2">
          <Play className="h-4 w-4" /> Request Provisioning
        </Button>
      ) : (
        <div className="space-y-4 animate-in fade-in duration-500">
          <Card className={`border-2 ${result.overBudget ? "border-red-500/30 bg-red-500/5" : "border-emerald-500/30 bg-emerald-500/5"}`}>
            <CardContent className="pt-5 space-y-3">
              <div className="flex items-center gap-2">
                {result.overBudget ? <ShieldAlert className="h-5 w-5 text-red-400" /> : <CheckCircle className="h-5 w-5 text-emerald-400" />}
                <p className="text-sm font-semibold text-foreground">
                  {result.overBudget ? "🚫 Budget Exceeded — Request Blocked" : "✅ Within Budget — Request Approved"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2 rounded bg-secondary/50">
                  <p className="text-muted-foreground">Resource Cost</p>
                  <p className="font-mono font-bold text-foreground">{formatCents(result.dailyCost)}/day</p>
                </div>
                <div className="p-2 rounded bg-secondary/50">
                  <p className="text-muted-foreground">Projected Total</p>
                  <p className="font-mono font-bold text-foreground">{formatCents(result.newTotal)}/day</p>
                </div>
                <div className="p-2 rounded bg-secondary/50">
                  <p className="text-muted-foreground">Budget Ceiling</p>
                  <p className="font-mono font-bold text-foreground">{formatCents(AGENT.dailyBudgetCents)}/day</p>
                </div>
                {result.overBudget && (
                  <div className="p-2 rounded bg-red-500/10">
                    <p className="text-muted-foreground">Overage</p>
                    <p className="font-mono font-bold text-red-400">+{formatCents(result.overageAmount)}</p>
                  </div>
                )}
              </div>

              {result.overBudget && (
                <div className="p-3 rounded bg-secondary/50 border border-border">
                  <p className="text-xs text-muted-foreground font-mono">
                    <TrendingUp className="h-3 w-3 inline mr-1" />
                    "Budget overflow detected. Agent <strong>{AGENT.name}</strong> requires {formatCents(result.dailyCost)}/day but only has {formatCents(AGENT.dailyBudgetCents - AGENT.usedTodayCents)} remaining. 
                    Request escalated to FinOps approval chain."
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Button onClick={reset} variant="outline" className="gap-2">
            <RotateCcw className="h-4 w-4" /> Try Another Resource
          </Button>
        </div>
      )}
    </div>
  );
}
