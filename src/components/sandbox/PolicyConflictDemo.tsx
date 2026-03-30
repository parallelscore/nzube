import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, RotateCcw, ArrowDown, Lock, Unlock, Shield, GitBranch } from "lucide-react";

interface PolicyNode {
  id: string;
  name: string;
  tier: "safety" | "compliance" | "culture";
  severity: "critical" | "high" | "medium" | "low";
  rule: string;
  environment: string;
}

const GLOBAL_POLICIES: PolicyNode[] = [
  { id: "g1", name: "No Public Storage", tier: "safety", severity: "critical", rule: "public_access = false", environment: "Global" },
  { id: "g2", name: "Require Encryption", tier: "compliance", severity: "high", rule: "encrypted = true", environment: "Global" },
  { id: "g3", name: "Max Instance: xlarge", tier: "culture", severity: "medium", rule: "max_instance_size ≤ xlarge", environment: "Global" },
];

const LOCAL_OVERRIDES: PolicyNode[] = [
  { id: "l1", name: "Allow Public Buckets (Dev)", tier: "safety", severity: "critical", rule: "public_access = true", environment: "Development" },
  { id: "l2", name: "Skip Encryption (Dev)", tier: "compliance", severity: "high", rule: "encrypted = false", environment: "Development" },
  { id: "l3", name: "Allow 4xlarge (Dev)", tier: "culture", severity: "medium", rule: "max_instance_size ≤ 4xlarge", environment: "Development" },
];

interface ResolutionResult {
  global: PolicyNode;
  local: PolicyNode;
  winner: "global" | "local";
  reason: string;
}

function resolvePolicies(): ResolutionResult[] {
  return [
    {
      global: GLOBAL_POLICIES[0],
      local: LOCAL_OVERRIDES[0],
      winner: "global",
      reason: "Safety policies are inherited from parent and can only be tightened, never loosened. The dev team cannot override 'No Public Storage'.",
    },
    {
      global: GLOBAL_POLICIES[1],
      local: LOCAL_OVERRIDES[1],
      winner: "global",
      reason: "Compliance policies cascade downward and cannot be relaxed by child environments. Encryption remains mandatory.",
    },
    {
      global: GLOBAL_POLICIES[2],
      local: LOCAL_OVERRIDES[2],
      winner: "local",
      reason: "Culture policies allow local overrides. Dev team can use larger instances for testing without violating safety or compliance.",
    },
  ];
}

const tierColor = (tier: string) => {
  if (tier === "safety") return "border-red-500/30 text-red-400 bg-red-500/10";
  if (tier === "compliance") return "border-amber-500/30 text-amber-400 bg-amber-500/10";
  return "border-blue-500/30 text-blue-400 bg-blue-500/10";
};

export function PolicyConflictDemo() {
  const [evaluated, setEvaluated] = useState(false);
  const [results, setResults] = useState<ResolutionResult[]>([]);

  const evaluate = () => {
    setResults(resolvePolicies());
    setEvaluated(true);
  };

  const reset = () => {
    setEvaluated(false);
    setResults([]);
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        A Dev environment tries to override three global policies — one Safety, one Compliance, and one Culture.
        See how the inheritance engine resolves each conflict differently based on policy tier.
      </p>

      {/* Hierarchy visual */}
      <Card className="bg-card border-border">
        <CardContent className="pt-5">
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary border border-border">
              <Shield className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">Global (Parent)</span>
            </div>
            <GitBranch className="h-5 w-5 text-muted-foreground rotate-180" />
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary border border-border">
              <span className="text-sm font-semibold text-foreground">🧪 Development (Child)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Before resolution — show both sides */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-foreground flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" /> Global Policies
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {GLOBAL_POLICIES.map(p => (
              <div key={p.id} className="flex items-center gap-2 p-2 rounded bg-secondary/50">
                <Lock className="h-3 w-3 text-muted-foreground shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground">{p.name}</p>
                  <code className="text-[10px] text-muted-foreground">{p.rule}</code>
                </div>
                <Badge className={`text-[10px] border ${tierColor(p.tier)}`}>{p.tier}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-foreground flex items-center gap-2">
              🧪 Dev Overrides (Attempted)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {LOCAL_OVERRIDES.map(p => (
              <div key={p.id} className="flex items-center gap-2 p-2 rounded bg-secondary/50">
                <Unlock className="h-3 w-3 text-muted-foreground shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground">{p.name}</p>
                  <code className="text-[10px] text-muted-foreground">{p.rule}</code>
                </div>
                <Badge className={`text-[10px] border ${tierColor(p.tier)}`}>{p.tier}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {!evaluated ? (
        <Button onClick={evaluate} className="gap-2">
          <Play className="h-4 w-4" /> Resolve Conflicts
        </Button>
      ) : (
        <div className="space-y-4 animate-in fade-in duration-500">
          {results.map((r, i) => (
            <Card key={i} className={`border-2 ${r.winner === "global" ? "border-red-500/20 bg-red-500/5" : "border-emerald-500/20 bg-emerald-500/5"}`}>
              <CardContent className="pt-5 space-y-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <Badge className={`border ${tierColor(r.global.tier)}`}>{r.global.tier.toUpperCase()}</Badge>
                  <span className="text-sm font-semibold text-foreground">{r.global.name}</span>
                  <span className="text-xs text-muted-foreground">vs</span>
                  <span className="text-sm font-semibold text-foreground">{r.local.name}</span>
                </div>

                <div className="flex items-center gap-3">
                  <ArrowDown className="h-4 w-4 text-muted-foreground" />
                  <div className={`px-3 py-1.5 rounded-lg text-xs font-bold ${r.winner === "global" ? "bg-red-500/10 text-red-400" : "bg-emerald-500/10 text-emerald-400"}`}>
                    {r.winner === "global" ? (
                      <><Lock className="h-3 w-3 inline mr-1" />Global Wins — Override Rejected</>
                    ) : (
                      <><Unlock className="h-3 w-3 inline mr-1" />Local Wins — Override Accepted</>
                    )}
                  </div>
                </div>

                <p className="text-xs text-muted-foreground">{r.reason}</p>
              </CardContent>
            </Card>
          ))}

          {/* Summary insight */}
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="pt-5">
              <p className="text-sm font-semibold text-foreground mb-1">
                <GitBranch className="h-4 w-4 inline mr-1.5 text-primary" />
                Inheritance Rule
              </p>
              <p className="text-xs text-muted-foreground">
                <strong>Safety</strong> and <strong>Compliance</strong> policies always cascade from parent to child — they can only be tightened, never loosened.
                <strong> Culture</strong> policies are soft constraints that allow local teams to override based on their needs. This prevents teams from accidentally weakening critical security controls while preserving flexibility for non-critical preferences.
              </p>
            </CardContent>
          </Card>

          <Button onClick={reset} variant="outline" className="gap-2">
            <RotateCcw className="h-4 w-4" /> Reset
          </Button>
        </div>
      )}
    </div>
  );
}
