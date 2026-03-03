import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/hooks/use-toast";
import { Beaker, CheckCircle, XCircle, AlertTriangle, Save } from "lucide-react";
import { evaluatePolicy, classifyRisk, recommendRouting, type EvaluationResult } from "@/lib/policy-evaluator";
import type { Database } from "@/integrations/supabase/types";

type Policy = Database["public"]["Tables"]["policies"]["Row"];

const RESOURCE_TYPES = ["ec2_instance", "s3_bucket", "rds_instance", "security_group", "iam_role", "vpc", "lambda_function"];

export default function Simulate() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState<"agent" | "manual">("agent");
  const [agentName, setAgentName] = useState("");
  const [resourceType, setResourceType] = useState("ec2_instance");
  const [configJSON, setConfigJSON] = useState('{\n  "instance_type": "t3.medium",\n  "region": "us-east-1",\n  "encrypted": true,\n  "tags": {\n    "environment": "staging",\n    "cost_center": "engineering"\n  }\n}');
  const [results, setResults] = useState<EvaluationResult[] | null>(null);
  const [riskLevel, setRiskLevel] = useState<string>("");
  const [routing, setRouting] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    supabase.from("policies").select("*").eq("status", "active").then(({ data }) => {
      setPolicies(data || []);
    });
  }, []);

  const runSimulation = () => {
    let config: Record<string, unknown>;
    try {
      config = JSON.parse(configJSON);
    } catch {
      toast({ title: "Invalid JSON", description: "Please enter valid JSON configuration.", variant: "destructive" });
      return;
    }

    const evalResults = policies.map((p) => evaluatePolicy(p, resourceType, config));
    const risk = classifyRisk(evalResults);
    const failCount = evalResults.filter((r) => r.result === "fail").length;
    const route = recommendRouting(risk, failCount);

    setResults(evalResults);
    setRiskLevel(risk);
    setRouting(route);
  };

  const saveAsChangeRequest = async () => {
    if (!results || !user) return;
    setSaving(true);

    let config: Record<string, unknown>;
    try { config = JSON.parse(configJSON); } catch { return; }

    const failCount = results.filter((r) => r.result === "fail").length;
    let status: "auto_approved" | "pending_review" | "blocked" = "auto_approved";
    if (routing === "Block") status = "blocked";
    else if (routing === "Flag for Review") status = "pending_review";

    const insertData = {
      title,
      description,
      source,
      agent_name: source === "agent" ? agentName : null,
      resource_type: resourceType,
      proposed_config: config as unknown as Database["public"]["Tables"]["change_requests"]["Insert"]["proposed_config"],
      risk_level: riskLevel as "low" | "medium" | "high",
      status,
      created_by: user.id,
    };
    const { data: cr, error } = await supabase.from("change_requests").insert(insertData).select().single();

    if (error || !cr) {
      toast({ title: "Error", description: error?.message || "Failed to save", variant: "destructive" });
      setSaving(false);
      return;
    }

    // Save evaluations
    const evals = results
      .filter((r) => r.policyId)
      .map((r) => ({
        change_request_id: cr.id,
        policy_id: r.policyId,
        result: r.result,
        reasoning: r.reasoning,
      }));

    if (evals.length > 0) {
      await supabase.from("policy_evaluations").insert(evals);
    }

    // Save ledger entry
    const passCount = results.filter((r) => r.result === "pass").length;
    await supabase.from("reasoning_ledger").insert({
      change_request_id: cr.id,
      intent_summary: description || title,
      agent_plan: source === "agent" ? `${agentName} requested: ${title}` : `Manual request: ${title}`,
      policies_evaluated: results.length,
      policies_passed: passCount,
      policies_failed: failCount,
      final_decision: status === "blocked" ? "rejected" : status === "auto_approved" ? "approved" : "escalated",
      decision_reasoning: `Risk: ${riskLevel}. ${failCount} policy failures detected. Routing: ${routing}.`,
      execution_status: "pending",
    });

    toast({ title: "Saved", description: "Change request saved with evaluations and audit trail." });
    setSaving(false);
  };

  const resultIcon = (r: string) => {
    if (r === "pass") return <CheckCircle className="h-4 w-4 text-success shrink-0" />;
    if (r === "fail") return <XCircle className="h-4 w-4 text-destructive shrink-0" />;
    return <AlertTriangle className="h-4 w-4 text-warning shrink-0" />;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Simulate a Change</h1>
        <p className="text-sm text-muted-foreground">Test what would happen if an AI agent submitted an infrastructure change</p>
      </div>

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
              <Label>Proposed Configuration (JSON)</Label>
              <Textarea
                value={configJSON}
                onChange={(e) => setConfigJSON(e.target.value)}
                className="bg-secondary font-mono text-xs min-h-[160px]"
              />
            </div>
            <Button onClick={runSimulation} className="w-full gap-2" disabled={!title}>
              <Beaker className="h-4 w-4" /> Run Simulation
            </Button>
          </CardContent>
        </Card>

        {results && (
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-base text-foreground flex items-center gap-3">
                Simulation Results
                <StatusBadge value={riskLevel} />
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-sm text-muted-foreground">Risk Classification</p>
                <p className="text-lg font-bold text-foreground capitalize">{riskLevel} Risk</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Recommended: <span className="font-medium text-foreground">{routing}</span>
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">
                  Policy Evaluations ({results.filter((r) => r.result === "pass").length} passed, {results.filter((r) => r.result === "fail").length} failed)
                </p>
                <div className="space-y-2 max-h-[300px] overflow-auto">
                  {results.map((r, i) => (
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
  );
}
