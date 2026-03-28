import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle, XCircle, AlertTriangle, Play, RotateCcw, Loader2, Terminal, ArrowRight } from "lucide-react";
import { evaluatePolicy, classifyRisk, recommendRouting, type EvaluationResult } from "@/lib/policy-evaluator";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";

type Policy = Database["public"]["Tables"]["policies"]["Row"];

const SAMPLE_TF_PLAN = `{
  "resource_changes": [
    {
      "type": "aws_s3_bucket",
      "name": "data_lake",
      "change": {
        "actions": ["create"],
        "after": {
          "bucket": "company-data-lake-prod",
          "acl": "public-read",
          "tags": { "environment": "production" },
          "server_side_encryption_configuration": null
        }
      }
    }
  ]
}`;

type SimPhase = "idle" | "parsing" | "evaluating" | "deciding" | "applying" | "complete" | "blocked";

interface PhaseLog {
  phase: string;
  message: string;
  status: "running" | "done" | "error" | "warn";
  timestamp: number;
}

function mapTerraformToConfig(tfPlan: any): { resourceType: string; name: string; config: Record<string, unknown> }[] {
  const changes = tfPlan.resource_changes || [];
  return changes.map((rc: any) => {
    const after = rc.change?.after || {};
    const tfType = rc.type || "";
    let resourceType = "ec2_instance";
    if (tfType.includes("s3")) resourceType = "s3_bucket";
    else if (tfType.includes("rds") || tfType.includes("db_instance")) resourceType = "rds_instance";
    else if (tfType.includes("security_group")) resourceType = "security_group";
    else if (tfType.includes("iam")) resourceType = "iam_role";
    else if (tfType.includes("vpc")) resourceType = "vpc";
    else if (tfType.includes("lambda")) resourceType = "lambda_function";

    const config: Record<string, unknown> = { ...after };
    if (after.acl === "public-read" || after.acl === "public-read-write") config.public_access = true;
    if (after.server_side_encryption_configuration) config.encrypted = true;
    else if (after.server_side_encryption_configuration === null) config.encrypted = false;
    if (after.storage_encrypted !== undefined) config.encrypted = after.storage_encrypted;
    if (after.tags) config.tags = after.tags;
    if (after.tags_all) config.tags = { ...after.tags, ...after.tags_all };

    return { resourceType, name: rc.name || resourceType, config };
  });
}

export function TerraformApplySimulator() {
  const [tfInput, setTfInput] = useState(SAMPLE_TF_PLAN);
  const [phase, setPhase] = useState<SimPhase>("idle");
  const [logs, setLogs] = useState<PhaseLog[]>([]);
  const [results, setResults] = useState<{ resource: string; results: EvaluationResult[]; risk: string; routing: string }[] | null>(null);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const { toast } = useToast();

  const addLog = useCallback((p: string, message: string, status: PhaseLog["status"] = "running") => {
    setLogs(prev => [...prev, { phase: p, message, status, timestamp: Date.now() }]);
  }, []);

  const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

  const runSimulation = async () => {
    setLogs([]);
    setResults(null);

    // Phase 1: Parse
    setPhase("parsing");
    addLog("parse", "Parsing Terraform plan JSON...");
    await delay(600);

    let plan: any;
    try {
      plan = JSON.parse(tfInput);
      const resources = mapTerraformToConfig(plan);
      addLog("parse", `Found ${resources.length} resource change(s)`, "done");
      if (resources.length === 0) {
        addLog("parse", "No resource_changes in plan", "error");
        setPhase("idle");
        return;
      }

      // Phase 2: Evaluate
      setPhase("evaluating");
      addLog("evaluate", "Fetching active policies...");
      await delay(400);

      let activePolicies = policies;
      if (activePolicies.length === 0) {
        const { data } = await supabase.from("policies").select("*").eq("status", "active");
        activePolicies = data || [];
        setPolicies(activePolicies);
      }
      addLog("evaluate", `Loaded ${activePolicies.length} active policies`, "done");
      await delay(300);

      const allResults = resources.map(({ resourceType, name, config }) => {
        addLog("evaluate", `Evaluating ${name} (${resourceType})...`);
        const evalResults = activePolicies.map(p => evaluatePolicy(p, resourceType, config));
        const risk = classifyRisk(evalResults);
        const failCount = evalResults.filter(r => r.result === "fail").length;
        const routing = recommendRouting(risk, failCount);
        return { resource: `${name} (${resourceType})`, results: evalResults, risk, routing };
      });
      await delay(500);

      const failedPolicies = allResults.flatMap(r => r.results.filter(e => e.result === "fail"));
      addLog("evaluate", `${failedPolicies.length} policy violation(s) detected`, failedPolicies.length > 0 ? "warn" : "done");

      // Phase 3: Decision
      setPhase("deciding");
      addLog("decision", "Computing risk classification and routing...");
      await delay(400);

      const hasBlocking = allResults.some(r => r.routing.includes("Block"));
      const hasFlagged = allResults.some(r => r.routing.includes("Review"));

      if (hasBlocking) {
        addLog("decision", "BLOCKED — Critical policy violations prevent apply", "error");
        await delay(300);
        setPhase("blocked");
      } else if (hasFlagged) {
        addLog("decision", "FLAGGED — Requires human review before apply", "warn");
        await delay(300);
        setPhase("complete");
      } else {
        addLog("decision", "AUTO-APPROVED — All policies pass", "done");
        await delay(300);

        // Phase 4: Simulated apply
        setPhase("applying");
        addLog("apply", "Initializing Terraform apply...");
        await delay(800);
        for (const r of allResults) {
          addLog("apply", `Creating ${r.resource}...`);
          await delay(600);
          addLog("apply", `${r.resource} created successfully`, "done");
          await delay(200);
        }
        addLog("apply", "Apply complete. All resources provisioned.", "done");
        await delay(300);
        setPhase("complete");
      }

      setResults(allResults);
    } catch {
      addLog("parse", "Invalid JSON — check your Terraform plan", "error");
      setPhase("idle");
      toast({ title: "Invalid JSON", variant: "destructive" });
    }
  };

  const reset = () => {
    setPhase("idle");
    setLogs([]);
    setResults(null);
  };

  const phaseIcon = (status: PhaseLog["status"]) => {
    if (status === "running") return <Loader2 className="h-3 w-3 animate-spin text-primary shrink-0" />;
    if (status === "done") return <CheckCircle className="h-3 w-3 text-emerald-500 shrink-0" />;
    if (status === "warn") return <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0" />;
    return <XCircle className="h-3 w-3 text-red-500 shrink-0" />;
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-base text-foreground flex items-center gap-2">
          <Terminal className="h-4 w-4 text-primary" />
          Terraform Execution Simulator
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Simulate the full Plan → Evaluate → Decide → Apply lifecycle
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          value={tfInput}
          onChange={(e) => setTfInput(e.target.value)}
          className="bg-secondary font-mono text-xs min-h-[180px]"
          placeholder="Paste Terraform plan JSON..."
          disabled={phase !== "idle"}
        />

        <div className="flex gap-3">
          {phase === "idle" ? (
            <Button onClick={runSimulation} className="gap-2">
              <Play className="h-4 w-4" /> Run Full Lifecycle
            </Button>
          ) : (
            <Button onClick={reset} variant="outline" className="gap-2">
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
          )}

          {/* Phase indicator */}
          {phase !== "idle" && (
            <div className="flex items-center gap-2">
              {(["parsing", "evaluating", "deciding", "applying"] as SimPhase[]).map((p, i) => (
                <div key={p} className="flex items-center gap-1">
                  <div className={`w-2 h-2 rounded-full transition-colors ${phase === p ? "bg-primary animate-pulse" : ["complete", "blocked"].includes(phase) || (["parsing", "evaluating", "deciding", "applying"].indexOf(phase) > i) ? "bg-emerald-500" : "bg-border"}`} />
                  <span className="text-[10px] text-muted-foreground capitalize hidden sm:inline">{p === "parsing" ? "Parse" : p === "evaluating" ? "Eval" : p === "deciding" ? "Decide" : "Apply"}</span>
                  {i < 3 && <ArrowRight className="h-3 w-3 text-border" />}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Terminal-style log output */}
        {logs.length > 0 && (
          <div className="bg-[hsl(var(--secondary))] rounded-lg border border-border p-4 max-h-[300px] overflow-y-auto font-mono text-xs space-y-1">
            {logs.map((log, i) => (
              <div key={i} className="flex items-start gap-2">
                {phaseIcon(log.status)}
                <span className="text-muted-foreground">[{log.phase}]</span>
                <span className={log.status === "error" ? "text-red-400" : log.status === "warn" ? "text-amber-400" : "text-foreground"}>{log.message}</span>
              </div>
            ))}
          </div>
        )}

        {/* Results summary */}
        {results && (phase === "complete" || phase === "blocked") && (
          <div className="space-y-3 pt-3 border-t border-border">
            {results.map((res, ri) => (
              <div key={ri} className="space-y-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <p className="text-sm font-semibold text-foreground font-mono">{res.resource}</p>
                  <Badge variant="outline" className={`text-xs ${res.risk === "high" ? "border-red-500/30 text-red-400" : res.risk === "medium" ? "border-amber-500/30 text-amber-400" : "border-emerald-500/30 text-emerald-400"}`}>
                    {res.risk} risk
                  </Badge>
                  <Badge variant="outline" className="text-xs">{res.routing}</Badge>
                </div>
                <div className="space-y-1 pl-2">
                  {res.results.filter(r => r.result !== "pass").map((r, i) => (
                    <div key={i} className="flex items-start gap-2 p-2 rounded bg-secondary/50">
                      {r.result === "fail" ? <XCircle className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" /> : <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground">{r.policyName}</p>
                        <p className="text-xs text-muted-foreground">{r.reasoning}</p>
                      </div>
                    </div>
                  ))}
                  {res.results.every(r => r.result === "pass") && (
                    <div className="flex items-center gap-2 p-2 rounded bg-emerald-500/5">
                      <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                      <p className="text-xs text-emerald-400">All policies passed</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
