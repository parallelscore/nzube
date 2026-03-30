import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, AlertTriangle, Play, RotateCcw, Server } from "lucide-react";
import { evaluatePolicy, classifyRisk, recommendRouting, adjustRiskForEnvironment, type EvaluationResult } from "@/lib/policy-evaluator";

const DEMO_POLICIES = [
  {
    id: "demo-1", name: "No Public S3 Buckets", description: "Block public ACLs on storage",
    severity: "critical" as const, status: "active" as const, tier: "safety" as const,
    rule_logic: { resource_types: ["s3_bucket"], conditions: { public_access: { equals: false } } },
    applicable_environments: null, tags: ["aws"], created_at: "", updated_at: "", created_by: null,
  },
  {
    id: "demo-2", name: "Require Encryption at Rest", description: "All storage must be encrypted",
    severity: "high" as const, status: "active" as const, tier: "compliance" as const,
    rule_logic: { resource_types: ["s3_bucket", "rds_instance"], conditions: { encrypted: { equals: true } } },
    applicable_environments: null, tags: ["encryption"], created_at: "", updated_at: "", created_by: null,
  },
  {
    id: "demo-3", name: "Require Environment Tags", description: "All resources must have environment tag",
    severity: "medium" as const, status: "active" as const, tier: "compliance" as const,
    rule_logic: { resource_types: ["s3_bucket", "ec2_instance", "rds_instance"], conditions: { required_tags: ["environment"] } },
    applicable_environments: null, tags: ["tagging"], created_at: "", updated_at: "", created_by: null,
  },
];

interface Environment {
  name: string;
  criticality: "low" | "medium" | "high" | "critical";
  color: string;
  icon: string;
}

const ENVIRONMENTS: Environment[] = [
  { name: "Development", criticality: "low", color: "bg-blue-500", icon: "🧪" },
  { name: "Staging", criticality: "medium", color: "bg-amber-500", icon: "🔬" },
  { name: "Production", criticality: "critical", color: "bg-red-500", icon: "🏭" },
];

// A config with a minor issue — missing encryption. Medium severity, interesting across envs.
const TEST_CONFIG = {
  bucket: "ml-model-outputs",
  public_access: false,
  encrypted: false,
  tags: { environment: "auto", team: "ml-ops" },
};

interface EnvResult {
  env: Environment;
  results: EvaluationResult[];
  baseRisk: string;
  adjustedRisk: string;
  routing: string;
}

export function EnvironmentEscalationDemo() {
  const [evaluated, setEvaluated] = useState(false);
  const [envResults, setEnvResults] = useState<EnvResult[]>([]);

  const evaluate = () => {
    const allResults = ENVIRONMENTS.map(env => {
      const evalResults = DEMO_POLICIES.map(p => evaluatePolicy(p, "s3_bucket", TEST_CONFIG));
      const baseRisk = classifyRisk(evalResults);
      const adjustedRisk = adjustRiskForEnvironment(baseRisk, env.criticality);
      const failCount = evalResults.filter(e => e.result === "fail").length;
      const routing = recommendRouting(adjustedRisk, failCount);
      return { env, results: evalResults, baseRisk, adjustedRisk, routing };
    });
    setEnvResults(allResults);
    setEvaluated(true);
  };

  const reset = () => {
    setEvaluated(false);
    setEnvResults([]);
  };

  const riskBadgeColor = (risk: string) => {
    if (risk === "high") return "border-red-500/30 text-red-400 bg-red-500/10";
    if (risk === "medium") return "border-amber-500/30 text-amber-400 bg-amber-500/10";
    return "border-emerald-500/30 text-emerald-400 bg-emerald-500/10";
  };

  const routingBadgeColor = (routing: string) => {
    if (routing.includes("Block")) return "border-red-500/30 text-red-400 bg-red-500/10";
    if (routing.includes("Review")) return "border-amber-500/30 text-amber-400 bg-amber-500/10";
    return "border-emerald-500/30 text-emerald-400 bg-emerald-500/10";
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        The same S3 bucket (missing encryption) is deployed to Dev, Staging, and Production.
        Watch how environment criticality escalates risk and changes the routing decision.
      </p>

      {/* Config preview */}
      <Card className="bg-card border-border">
        <CardContent className="pt-4">
          <p className="text-xs font-medium text-muted-foreground mb-2">Identical Config Deployed to All Environments:</p>
          <pre className="text-xs text-foreground font-mono bg-secondary/50 p-3 rounded-lg">{JSON.stringify(TEST_CONFIG, null, 2)}</pre>
          <p className="text-xs text-amber-400 mt-2">⚠ Note: <code className="font-mono">encrypted: false</code> — a compliance violation</p>
        </CardContent>
      </Card>

      {!evaluated ? (
        <Button onClick={evaluate} className="gap-2">
          <Play className="h-4 w-4" /> Deploy to All Environments
        </Button>
      ) : (
        <div className="space-y-4 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {envResults.map((er, i) => (
              <Card key={i} className="bg-card border-border">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{er.env.icon}</span>
                    <CardTitle className="text-sm text-foreground">{er.env.name}</CardTitle>
                  </div>
                  <Badge variant="outline" className="text-[10px] w-fit">
                    Criticality: {er.env.criticality}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Policy results */}
                  {er.results.map((r, ri) => (
                    <div key={ri} className="flex items-start gap-1.5">
                      {r.result === "pass" ? <CheckCircle className="h-3 w-3 text-emerald-500 shrink-0 mt-0.5" /> : r.result === "fail" ? <XCircle className="h-3 w-3 text-red-500 shrink-0 mt-0.5" /> : <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" />}
                      <span className="text-[11px] text-muted-foreground">{r.policyName}</span>
                    </div>
                  ))}

                  <div className="border-t border-border pt-3 space-y-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-muted-foreground w-16">Base Risk</span>
                      <Badge className={`text-[10px] border ${riskBadgeColor(er.baseRisk)}`}>{er.baseRisk}</Badge>
                    </div>
                    {er.baseRisk !== er.adjustedRisk && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-muted-foreground w-16">Adjusted</span>
                        <Badge className={`text-[10px] border ${riskBadgeColor(er.adjustedRisk)}`}>{er.adjustedRisk} ↑</Badge>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-muted-foreground w-16">Routing</span>
                      <Badge className={`text-[10px] border ${routingBadgeColor(er.routing)}`}>{er.routing}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Insight callout */}
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="pt-5">
              <p className="text-sm font-semibold text-foreground mb-1">
                <Server className="h-4 w-4 inline mr-1.5 text-primary" />
                Key Insight: Same Config, Different Outcomes
              </p>
              <p className="text-xs text-muted-foreground">
                The missing encryption is a medium-severity compliance issue. In <strong>Dev</strong>, it's auto-approved because the environment is low-criticality. 
                In <strong>Staging</strong>, the risk is escalated to require human review. 
                In <strong>Production</strong>, the critical environment pushes it to a block — the same violation, three different decisions, all context-aware.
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
