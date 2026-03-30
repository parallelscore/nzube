import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, AlertTriangle, Play, RotateCcw, UserCheck, ShieldAlert, ShieldQuestion } from "lucide-react";
import { evaluatePolicy, classifyRisk, recommendRouting, type EvaluationResult } from "@/lib/policy-evaluator";

const DEMO_POLICIES = [
  {
    id: "demo-1", name: "No Public S3 Buckets", description: "Block public ACLs on storage",
    severity: "critical" as const, status: "active" as const, tier: "safety" as const,
    rule_logic: { resource_types: ["s3_bucket"], conditions: { public_access: { equals: false } } },
    applicable_environments: null, tags: ["aws"], created_at: "", updated_at: "", created_by: null,
  },
  {
    id: "demo-2", name: "Require Encryption at Rest", description: "All storage must be encrypted",
    severity: "critical" as const, status: "active" as const, tier: "compliance" as const,
    rule_logic: { resource_types: ["s3_bucket", "rds_instance"], conditions: { encrypted: { equals: true } } },
    applicable_environments: null, tags: ["encryption"], created_at: "", updated_at: "", created_by: null,
  },
  {
    id: "demo-3", name: "Require Environment Tags", description: "All resources must have environment tag",
    severity: "high" as const, status: "active" as const, tier: "compliance" as const,
    rule_logic: { resource_types: ["s3_bucket", "ec2_instance", "rds_instance"], conditions: { required_tags: ["environment"] } },
    applicable_environments: null, tags: ["tagging"], created_at: "", updated_at: "", created_by: null,
  },
];

interface AgentProfile {
  name: string;
  trustLevel: "new" | "trusted" | "restricted";
  trustScore: number;
  icon: typeof UserCheck;
  description: string;
  color: string;
}

const AGENTS: AgentProfile[] = [
  {
    name: "deploy-bot-senior",
    trustLevel: "trusted",
    trustScore: 92,
    icon: UserCheck,
    description: "Veteran agent with a strong compliance track record. Gets auto-approval on low-risk changes.",
    color: "text-emerald-400",
  },
  {
    name: "new-intern-agent",
    trustLevel: "new",
    trustScore: 50,
    icon: ShieldQuestion,
    description: "Recently registered agent with no history. All changes require human review.",
    color: "text-amber-400",
  },
  {
    name: "suspended-rogue-bot",
    trustLevel: "restricted",
    trustScore: 15,
    icon: ShieldAlert,
    description: "Agent with multiple past violations. All changes are blocked pending investigation.",
    color: "text-red-400",
  },
];

const TEST_CONFIG = {
  bucket: "analytics-exports",
  public_access: false,
  encrypted: true,
  tags: { environment: "staging", team: "data" },
};

function adjustRoutingForTrust(baseRisk: string, baseRouting: string, trustLevel: string): { routing: string; reason: string } {
  if (trustLevel === "restricted") {
    return { routing: "🚫 Block — Agent Restricted", reason: "Restricted agents cannot make any changes without manual reinstatement." };
  }
  if (trustLevel === "new") {
    if (baseRouting.includes("Auto")) {
      return { routing: "⏳ Flag for Review", reason: "New agents cannot auto-approve. Escalated to human reviewer." };
    }
    return { routing: baseRouting, reason: "Already requires review — no change from trust adjustment." };
  }
  // trusted
  if (baseRisk === "low") {
    return { routing: "✅ Auto-approve", reason: "Trusted agent + low risk = automatic approval." };
  }
  return { routing: baseRouting, reason: "Trust level is high, but risk requires additional review." };
}

export function AgentTrustDemo() {
  const [selectedAgent, setSelectedAgent] = useState<number | null>(null);
  const [evaluated, setEvaluated] = useState(false);
  const [results, setResults] = useState<EvaluationResult[]>([]);
  const [risk, setRisk] = useState("");
  const [adjustedRouting, setAdjustedRouting] = useState<{ routing: string; reason: string } | null>(null);
  const [baseRouting, setBaseRouting] = useState("");

  const evaluate = () => {
    if (selectedAgent === null) return;
    const agent = AGENTS[selectedAgent];
    const evalResults = DEMO_POLICIES.map(p => evaluatePolicy(p, "s3_bucket", TEST_CONFIG));
    const r = classifyRisk(evalResults);
    const failCount = evalResults.filter(e => e.result === "fail").length;
    const base = recommendRouting(r, failCount);
    const adjusted = adjustRoutingForTrust(r, base, agent.trustLevel);

    setResults(evalResults);
    setRisk(r);
    setBaseRouting(base);
    setAdjustedRouting(adjusted);
    setEvaluated(true);
  };

  const reset = () => {
    setSelectedAgent(null);
    setEvaluated(false);
    setResults([]);
    setAdjustedRouting(null);
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        The same compliant S3 bucket config is submitted by three agents with different trust levels.
        See how identity and history change the routing decision.
      </p>

      {/* Config preview */}
      <Card className="bg-card border-border">
        <CardContent className="pt-4">
          <p className="text-xs font-medium text-muted-foreground mb-2">Identical Config Submitted by All Agents:</p>
          <pre className="text-xs text-foreground font-mono bg-secondary/50 p-3 rounded-lg">{JSON.stringify(TEST_CONFIG, null, 2)}</pre>
        </CardContent>
      </Card>

      {/* Agent selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {AGENTS.map((agent, i) => {
          const Icon = agent.icon;
          const isSelected = selectedAgent === i;
          return (
            <Card
              key={i}
              className={`cursor-pointer transition-all border-2 ${isSelected ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}
              onClick={() => { if (!evaluated) { setSelectedAgent(i); } }}
            >
              <CardContent className="pt-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Icon className={`h-5 w-5 ${agent.color}`} />
                  <span className="font-mono text-sm font-semibold text-foreground">{agent.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">{agent.trustLevel}</Badge>
                  <span className="text-xs text-muted-foreground">Score: {agent.trustScore}/100</span>
                </div>
                <p className="text-xs text-muted-foreground">{agent.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Action */}
      {!evaluated ? (
        <Button onClick={evaluate} disabled={selectedAgent === null} className="gap-2">
          <Play className="h-4 w-4" /> Evaluate as Selected Agent
        </Button>
      ) : (
        <div className="space-y-4 animate-in fade-in duration-500">
          {/* Policy results */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-foreground">Policy Evaluation (same for all agents)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {results.map((r, i) => (
                <div key={i} className="flex items-start gap-2 p-2 rounded bg-secondary/50">
                  {r.result === "pass" ? <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" /> : r.result === "fail" ? <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" /> : <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />}
                  <div>
                    <p className="text-xs font-medium text-foreground">{r.policyName}</p>
                    <p className="text-xs text-muted-foreground">{r.reasoning}</p>
                  </div>
                </div>
              ))}
              <div className="flex gap-2 pt-2">
                <Badge variant="outline" className="text-xs">Base Risk: {risk}</Badge>
                <Badge variant="outline" className="text-xs">Base Routing: {baseRouting}</Badge>
              </div>
            </CardContent>
          </Card>

          {/* Trust-adjusted decision */}
          {adjustedRouting && selectedAgent !== null && (
            <Card className={`border-2 ${AGENTS[selectedAgent].trustLevel === "restricted" ? "border-red-500/30 bg-red-500/5" : AGENTS[selectedAgent].trustLevel === "new" ? "border-amber-500/30 bg-amber-500/5" : "border-emerald-500/30 bg-emerald-500/5"}`}>
              <CardContent className="pt-5 space-y-2">
                <p className="text-sm font-semibold text-foreground">
                  Trust-Adjusted Decision for <span className="font-mono">{AGENTS[selectedAgent].name}</span>
                </p>
                <p className="text-lg font-bold text-foreground">{adjustedRouting.routing}</p>
                <p className="text-xs text-muted-foreground">{adjustedRouting.reason}</p>
              </CardContent>
            </Card>
          )}

          <Button onClick={reset} variant="outline" className="gap-2">
            <RotateCcw className="h-4 w-4" /> Try Another Agent
          </Button>
        </div>
      )}
    </div>
  );
}
