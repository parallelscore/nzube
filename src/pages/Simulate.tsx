import { useEffect, useState } from "react";
import { ContextualTip } from "@/components/ContextualTip";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/audit";
import { useAuth } from "@/hooks/useAuth";
import { useEnvironment } from "@/hooks/useEnvironment";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { StatusBadge } from "@/components/StatusBadge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Beaker, CheckCircle, XCircle, AlertTriangle, Save, Loader2, ShieldAlert, ShieldCheck, ShieldX, Info } from "lucide-react";
import { evaluatePolicy, classifyRisk, recommendRouting, adjustRiskForEnvironment, type EvaluationResult } from "@/lib/policy-evaluator";
import { estimateCostDiff } from "@/lib/cost-estimator";
import { CostDiffDisplay } from "@/components/CostDiffDisplay";
import type { Database } from "@/integrations/supabase/types";

type Policy = Database["public"]["Tables"]["policies"]["Row"];

const RESOURCE_TYPES = [
  "ec2_instance", "s3_bucket", "rds_instance", "security_group", "iam_role", "vpc", "lambda_function",
  "github_repository", "github_branch_protection", "github_action",
  "k8s_deployment", "k8s_pod", "k8s_service", "k8s_namespace",
  "stripe_api_key", "stripe_webhook", "stripe_refund",
];

interface AIEvalResult {
  policyId: string;
  policyName: string;
  tier: string;
  severity: string;
  result: "pass" | "fail" | "warning";
  reasoning: string;
  remediation: string | null;
}

interface AIDecision {
  risk_level: "low" | "medium" | "high";
  decision: "auto_approve" | "flag_for_review" | "block";
  reasoning: string;
  key_concerns: string[];
}

export default function Simulate() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState<"agent" | "manual">("agent");
  const [agentName, setAgentName] = useState("");
  const [resourceType, setResourceType] = useState("ec2_instance");
  const [configJSON, setConfigJSON] = useState('{\n  "instance_type": "t3.medium",\n  "region": "us-east-1",\n  "encrypted": true,\n  "tags": {\n    "environment": "staging",\n    "cost_center": "engineering"\n  }\n}');
  const [currentConfigJSON, setCurrentConfigJSON] = useState('');
  const [environmentId, setEnvironmentId] = useState<string>("");

  // AI results
  const [aiEvals, setAiEvals] = useState<AIEvalResult[] | null>(null);
  const [aiDecision, setAiDecision] = useState<AIDecision | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);

  // Static fallback results
  const [staticResults, setStaticResults] = useState<EvaluationResult[] | null>(null);
  const [staticRisk, setStaticRisk] = useState("");
  const [staticRouting, setStaticRouting] = useState("");

  const [evaluating, setEvaluating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const { environments } = useEnvironment();

  const selectedEnv = environments.find((e) => e.id === environmentId);

  useEffect(() => {
    supabase.from("policies").select("*").eq("status", "active").then(({ data }) => {
      // Filter policies by environment if selected
      let filtered = data || [];
      if (environmentId) {
        filtered = filtered.filter((p: any) => {
          const envs = p.applicable_environments as string[] | null;
          return !envs || envs.length === 0 || envs.includes(environmentId);
        });
      }
      setPolicies(filtered);
    });
  }, [environmentId]);

  const runSimulation = async () => {
    let config: Record<string, unknown>;
    let currentConfig: Record<string, unknown> | null = null;
    try {
      config = JSON.parse(configJSON);
    } catch {
      toast({ title: "Invalid JSON", description: "Please enter valid JSON for proposed configuration.", variant: "destructive" });
      return;
    }
    if (currentConfigJSON.trim()) {
      try {
        currentConfig = JSON.parse(currentConfigJSON);
      } catch {
        toast({ title: "Invalid JSON", description: "Please enter valid JSON for current configuration.", variant: "destructive" });
        return;
      }
    }

    setEvaluating(true);
    setAiEvals(null);
    setAiDecision(null);
    setStaticResults(null);
    setUsingFallback(false);
    setProgress(0);
    setProgressText(`Evaluating ${policies.length} policies with AI...`);

    // Simulate progress while waiting
    const progressInterval = setInterval(() => {
      setProgress((p) => Math.min(p + 3, 90));
    }, 300);

    try {
      const { data, error } = await supabase.functions.invoke("evaluate-policies", {
        body: {
          policies: policies.map((p) => ({
            id: p.id,
            name: p.name,
            description: p.description,
            tier: p.tier,
            severity: p.severity,
            rule_logic: p.rule_logic,
          })),
          change: {
            title,
            description,
            resource_type: resourceType,
            proposed_config: config,
            ...(currentConfig ? { current_config: currentConfig } : {}),
          },
          ...(selectedEnv ? {
            environment: {
              name: selectedEnv.display_name || selectedEnv.name,
              criticality: selectedEnv.criticality,
            },
          } : {}),
          ...(source === "agent" && agentName ? {
            agent: {
              name: agentName,
              trust_level: "new",
              authorized_resources: [],
            },
          } : {}),
        },
      });

      clearInterval(progressInterval);

      if (error || data?.error) {
        throw new Error(data?.error || error?.message || "AI evaluation failed");
      }

      setProgress(100);
      setProgressText("Evaluation complete!");
      setAiEvals(data.evaluations);
      setAiDecision(data.decision);
      await logAuditEvent({ action: "simulation_run", resourceType: "simulation", details: { title, resourceType, policiesEvaluated: data.evaluations?.length, decision: data.decision?.decision, riskLevel: data.decision?.risk_level } });
    } catch (e) {
      clearInterval(progressInterval);
      console.error("AI eval failed, falling back:", e);

      // Fallback to static evaluation
      const evalResults = policies.map((p) => evaluatePolicy(p, resourceType, config));
      let risk = classifyRisk(evalResults);
      // Adjust risk based on environment criticality
      if (selectedEnv) {
        risk = adjustRiskForEnvironment(risk, selectedEnv.criticality);
      }
      const failCount = evalResults.filter((r) => r.result === "fail").length;
      const route = recommendRouting(risk, failCount);

      setStaticResults(evalResults);
      setStaticRisk(risk);
      setStaticRouting(route);
      setUsingFallback(true);
      setProgress(100);
      setProgressText("Evaluation complete (static)");

      toast({
        title: "AI evaluation unavailable",
        description: "Using static rule matching as fallback.",
      });
    }

    setEvaluating(false);
  };

  const hasResults = aiEvals !== null || staticResults !== null;

  // Derive values for saving
  const effectiveRisk = aiDecision?.risk_level || staticRisk;
  const effectiveRouting = aiDecision
    ? aiDecision.decision === "block" ? "Block" : aiDecision.decision === "flag_for_review" ? "Flag for Review" : "Auto-approve"
    : staticRouting;
  const effectiveEvals = aiEvals || staticResults;

  const saveAsChangeRequest = async () => {
    if (!effectiveEvals || !user) return;
    setSaving(true);

    let config: Record<string, unknown>;
    try { config = JSON.parse(configJSON); } catch { return; }

    const failCount = aiEvals
      ? aiEvals.filter((r) => r.result === "fail").length
      : (staticResults || []).filter((r) => r.result === "fail").length;

    let status: "auto_approved" | "pending_review" | "blocked" = "auto_approved";
    if (effectiveRouting === "Block") status = "blocked";
    else if (effectiveRouting === "Flag for Review") status = "pending_review";

    const insertData = {
      title,
      description,
      source,
      agent_name: source === "agent" ? agentName : null,
      resource_type: resourceType,
      proposed_config: config as unknown as Database["public"]["Tables"]["change_requests"]["Insert"]["proposed_config"],
      risk_level: effectiveRisk as "low" | "medium" | "high",
      status,
      created_by: user.id,
      environment_id: environmentId || null,
    } as any;
    const { data: cr, error } = await supabase.from("change_requests").insert(insertData).select().single();

    if (error || !cr) {
      toast({ title: "Error", description: error?.message || "Failed to save", variant: "destructive" });
      setSaving(false);
      return;
    }

    const evals = aiEvals
      ? aiEvals.map((r) => ({
          change_request_id: cr.id,
          policy_id: r.policyId,
          result: r.result,
          reasoning: r.reasoning + (r.remediation ? ` Remediation: ${r.remediation}` : ""),
        }))
      : (staticResults || []).filter((r) => r.policyId).map((r) => ({
          change_request_id: cr.id,
          policy_id: r.policyId,
          result: r.result,
          reasoning: r.reasoning,
        }));

    if (evals.length > 0) {
      await supabase.from("policy_evaluations").insert(evals);
    }

    const passCount = (aiEvals || staticResults || []).filter((r) => r.result === "pass").length;
    await supabase.from("reasoning_ledger").insert({
      change_request_id: cr.id,
      intent_summary: description || title,
      agent_plan: source === "agent" ? `${agentName} requested: ${title}` : `Manual request: ${title}`,
      policies_evaluated: (aiEvals || staticResults || []).length,
      policies_passed: passCount,
      policies_failed: failCount,
      final_decision: status === "blocked" ? "rejected" : status === "auto_approved" ? "approved" : "escalated",
      decision_reasoning: aiDecision?.reasoning || `Risk: ${effectiveRisk}. ${failCount} policy failures. Routing: ${effectiveRouting}.`,
      execution_status: "pending",
    });

    toast({ title: "Saved", description: "Change request saved with evaluations and audit trail." });
    setSaving(false);
  };

  const resultIcon = (r: string, size = "h-4 w-4") => {
    if (r === "pass") return <CheckCircle className={`${size} text-success shrink-0`} />;
    if (r === "fail") return <XCircle className={`${size} text-destructive shrink-0`} />;
    return <AlertTriangle className={`${size} text-warning shrink-0`} />;
  };

  const decisionBadge = (decision: string) => {
    if (decision === "block") return (
      <div className="flex items-center gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/30">
        <ShieldX className="h-8 w-8 text-destructive" />
        <div>
          <p className="text-lg font-bold text-destructive">Block</p>
          <p className="text-sm text-muted-foreground">This change should not proceed</p>
        </div>
      </div>
    );
    if (decision === "flag_for_review") return (
      <div className="flex items-center gap-3 p-4 rounded-lg bg-warning/10 border border-warning/30">
        <ShieldAlert className="h-8 w-8 text-warning" />
        <div>
          <p className="text-lg font-bold text-warning">Flag for Review</p>
          <p className="text-sm text-muted-foreground">Requires human review before proceeding</p>
        </div>
      </div>
    );
    return (
      <div className="flex items-center gap-3 p-4 rounded-lg bg-success/10 border border-success/30">
        <ShieldCheck className="h-8 w-8 text-success" />
        <div>
          <p className="text-lg font-bold text-success">Auto-Approve</p>
          <p className="text-sm text-muted-foreground">Safe to proceed automatically</p>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Simulate a Change</h1>
        <p className="text-sm text-muted-foreground">Test what would happen if an AI agent submitted an infrastructure change</p>
      </div>

      <ContextualTip tipId="simulate_sandbox" message="Tip: This is a safe sandbox. Nothing gets executed — simulations only evaluate against your policies." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-base text-foreground">Change Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Deploy new staging database" className="bg-secondary" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is being requested..." className="bg-secondary" />
            </div>
            <div className="space-y-2">
              <Label>Source</Label>
              <RadioGroup value={source} onValueChange={(v) => setSource(v as "agent" | "manual")} className="flex gap-4">
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="agent" id="agent" />
                  <Label htmlFor="agent">Agent</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="manual" id="manual" />
                  <Label htmlFor="manual">Manual</Label>
                </div>
              </RadioGroup>
            </div>
            {source === "agent" && (
              <div className="space-y-2">
                <Label>Agent Name</Label>
                <Input value={agentName} onChange={(e) => setAgentName(e.target.value)} placeholder="infra-agent-prod" className="bg-secondary" />
              </div>
            )}
            <div className="space-y-2">
              <Label>Environment</Label>
              <Select value={environmentId} onValueChange={setEnvironmentId}>
                <SelectTrigger className="bg-secondary"><SelectValue placeholder="Select environment" /></SelectTrigger>
                <SelectContent>
                  {environments.map((env) => (
                    <SelectItem key={env.id} value={env.id}>
                      <span className="flex items-center gap-2">
                        <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: env.color || "#6366F1" }} />
                        {env.display_name || env.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Resource Type</Label>
              <Select value={resourceType} onValueChange={setResourceType}>
                <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {RESOURCE_TYPES.map((rt) => (
                    <SelectItem key={rt} value={rt}>{rt.replace(/_/g, " ")}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Current Configuration (JSON, optional)</Label>
              <p className="text-xs text-muted-foreground">If modifying an existing resource, paste its current config here for diff-based evaluation.</p>
              <Textarea
                value={currentConfigJSON}
                onChange={(e) => setCurrentConfigJSON(e.target.value)}
                className="bg-secondary font-mono text-xs min-h-[100px]"
                placeholder='{\n  "instance_type": "t3.small",\n  "encrypted": false\n}'
              />
            </div>
            <div className="space-y-2">
              <Label>Proposed Configuration (JSON)</Label>
              <Textarea
                value={configJSON}
                onChange={(e) => setConfigJSON(e.target.value)}
                className="bg-secondary font-mono text-xs min-h-[160px]"
              />
            </div>
            <Button onClick={runSimulation} className="w-full gap-2" disabled={!title || evaluating}>
              {evaluating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Beaker className="h-4 w-4" />}
              {evaluating ? "Evaluating..." : "Run Simulation"}
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {/* Progress indicator */}
          {evaluating && (
            <Card className="bg-card border-border">
              <CardContent className="pt-6 space-y-3">
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">{progressText}</p>
                </div>
                <Progress value={progress} className="h-2" />
              </CardContent>
            </Card>
          )}

          {/* AI Results */}
          {aiDecision && aiEvals && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-base text-foreground flex items-center gap-3">
                  AI Evaluation Results
                  <StatusBadge value={aiDecision.risk_level} />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Cost Impact */}
                {(() => {
                  try {
                    const config = JSON.parse(configJSON);
                    const currentConfig = currentConfigJSON.trim() ? JSON.parse(currentConfigJSON) : null;
                    const cost = estimateCostDiff(resourceType, config, currentConfig);
                    if (cost.proposed > 0) {
                      return <CostDiffDisplay currentCost={cost.current} proposedCost={cost.proposed} diff={cost.diff} />;
                    }
                  } catch {}
                  return null;
                })()}

                {/* Decision badge */}
                {decisionBadge(aiDecision.decision)}

                {/* Key concerns */}
                {aiDecision.key_concerns && aiDecision.key_concerns.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">Key Concerns</p>
                    <ul className="space-y-1 pl-4">
                      {aiDecision.key_concerns.map((c, i) => (
                        <li key={i} className="text-sm text-muted-foreground list-disc">{c}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Overall assessment */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">Overall Assessment</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{aiDecision.reasoning}</p>
                </div>

                {/* Policy eval details */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    Policy Evaluation Details ({aiEvals.filter((r) => r.result === "pass").length} passed, {aiEvals.filter((r) => r.result === "fail").length} failed, {aiEvals.filter((r) => r.result === "warning").length} warnings)
                  </p>
                  <Accordion type="multiple" className="space-y-1">
                    {aiEvals.map((ev, i) => (
                      <AccordionItem key={i} value={`eval-${i}`} className="border border-border rounded-lg px-3">
                        <AccordionTrigger className="py-3 hover:no-underline">
                          <div className="flex items-center gap-2 text-left">
                            {resultIcon(ev.result)}
                            <span className="text-sm font-medium text-foreground">{ev.policyName}</span>
                            <StatusBadge value={ev.tier} />
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="pb-3 space-y-2">
                          <p className="text-sm text-muted-foreground">{ev.reasoning}</p>
                          {ev.remediation && (
                            <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 flex gap-2">
                              <Info className="h-4 w-4 text-warning mt-0.5 shrink-0" />
                              <p className="text-sm text-muted-foreground">{ev.remediation}</p>
                            </div>
                          )}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>

                <Button onClick={saveAsChangeRequest} variant="outline" className="w-full gap-2" disabled={saving}>
                  <Save className="h-4 w-4" /> Save as Change Request
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Static fallback results */}
          {usingFallback && staticResults && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-base text-foreground flex items-center gap-3">
                  Simulation Results
                  <StatusBadge value={staticRisk} />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 flex gap-2">
                  <AlertTriangle className="h-4 w-4 text-warning mt-0.5 shrink-0" />
                  <p className="text-sm text-muted-foreground">AI evaluation unavailable. Using static rule matching.</p>
                </div>

                <div className="p-3 rounded-lg bg-secondary">
                  <p className="text-sm text-muted-foreground">Risk Classification</p>
                  <p className="text-lg font-bold text-foreground capitalize">{staticRisk} Risk</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Recommended: <span className="font-medium text-foreground">{staticRouting}</span>
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    Policy Evaluations ({staticResults.filter((r) => r.result === "pass").length} passed, {staticResults.filter((r) => r.result === "fail").length} failed)
                  </p>
                  <div className="space-y-2 max-h-[300px] overflow-auto">
                    {staticResults.map((r, i) => (
                      <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-secondary">
                        {resultIcon(r.result)}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">{r.policyName}</p>
                          <p className="text-xs text-muted-foreground">{r.reasoning}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Button onClick={saveAsChangeRequest} variant="outline" className="w-full gap-2" disabled={saving}>
                  <Save className="h-4 w-4" /> Save as Change Request
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
