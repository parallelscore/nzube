import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/audit";
import { useAuth } from "@/hooks/useAuth";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Loader2, ArrowLeft, Info } from "lucide-react";
import { EnvironmentMultiSelect } from "@/components/EnvironmentMultiSelect";

const EXAMPLE_PROMPTS = [
  "No public S3 buckets allowed",
  "All production databases must be encrypted at rest",
  "Security groups must not allow unrestricted ingress on any port",
  "All resources must be tagged with a cost center and environment",
  "Lambda functions must have a timeout under 300 seconds",
];

const RESOURCE_TYPES = [
  "ec2_instance", "s3_bucket", "rds_instance", "security_group", "iam_role", "vpc", "lambda_function",
  "github_repository", "github_branch_protection", "github_action",
  "k8s_deployment", "k8s_pod", "k8s_service", "k8s_namespace",
  "stripe_api_key", "stripe_webhook", "stripe_refund",
];
const CONDITIONS = [
  "must_have_tag", "must_not_be_public", "must_be_encrypted", "must_be_in_region", "must_have_backup", "max_instance_size",
  "must_not_be_public_repo", "must_have_branch_protection", "must_not_bypass_branch_protection",
  "must_not_be_privileged", "must_not_use_host_network", "must_have_resource_limits",
  "must_not_be_live_key", "must_limit_refund_amount",
];
const OPERATORS = ["equals", "not_equals", "contains", "greater_than", "less_than"];

interface GeneratedPolicy {
  name: string;
  description: string;
  tier: "safety" | "compliance";
  severity: "critical" | "high" | "medium" | "low";
  tags: string[];
  rule_logic: { resource_type: string; condition: string; operator: string; value: string };
  reasoning: string;
}

type Step = "input" | "loading" | "review";

export function AIPolicyDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}) {
  const [step, setStep] = useState<Step>("input");
  const [prompt, setPrompt] = useState("");
  const [policy, setPolicy] = useState<GeneratedPolicy | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  // Editable fields for review step
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [tier, setTier] = useState<"safety" | "compliance">("compliance");
  const [severity, setSeverity] = useState<"critical" | "high" | "medium" | "low">("medium");
  const [tagsInput, setTagsInput] = useState("");
  const [resourceType, setResourceType] = useState("");
  const [condition, setCondition] = useState("");
  const [operator, setOperator] = useState("");
  const [ruleValue, setRuleValue] = useState("");
  const [reasoning, setReasoning] = useState("");
  const [status, setStatus] = useState<"active" | "draft">("active");
  const [applicableEnvironments, setApplicableEnvironments] = useState<string[]>([]);

  const reset = () => {
    setStep("input");
    setPrompt("");
    setPolicy(null);
  };

  const handleClose = (o: boolean) => {
    if (!o) reset();
    onOpenChange(o);
  };

  const populateFields = (p: GeneratedPolicy) => {
    setName(p.name || "");
    setDescription(p.description || "");
    setTier(p.tier === "safety" ? "safety" : "compliance");
    setSeverity(["critical", "high", "medium", "low"].includes(p.severity) ? p.severity : "medium");
    setTagsInput((p.tags || []).join(", "));
    setResourceType(p.rule_logic?.resource_type || "ec2_instance");
    setCondition(p.rule_logic?.condition || "must_have_tag");
    setOperator(p.rule_logic?.operator || "equals");
    setRuleValue(p.rule_logic?.value || "");
    setReasoning(p.reasoning || "");
    setStatus("active");
    setApplicableEnvironments([]);
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setStep("loading");

    try {
      const { data, error } = await supabase.functions.invoke("generate-policy", {
        body: { prompt: prompt.trim() },
      });

      if (error) throw error;

      if (data?.error === "parse_failed") {
        toast({ title: "Parse Error", description: "Couldn't parse the AI response. Please try rephrasing your policy.", variant: "destructive" });
        setStep("input");
        return;
      }

      if (data?.error) {
        toast({ title: "Error", description: data.error, variant: "destructive" });
        setStep("input");
        return;
      }

      const gen = data.policy as GeneratedPolicy;
      setPolicy(gen);
      populateFields(gen);
      setStep("review");
    } catch (e: any) {
      console.error("AI generation error:", e);
      toast({ title: "AI Generation Failed", description: "AI generation failed. Please try the manual policy creator.", variant: "destructive" });
      setStep("input");
    }
  };

  const handleSave = async () => {
    const { data: created, error } = await supabase.from("policies").insert({
      name,
      description,
      tier,
      severity,
      status,
      tags: tagsInput.split(",").map((t) => t.trim()).filter(Boolean),
      rule_logic: { resource_type: resourceType, condition, operator, value: ruleValue },
      created_by: user?.id,
      applicable_environments: applicableEnvironments.length > 0 ? applicableEnvironments : null,
    } as any).select().single();

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    await logAuditEvent({ action: "policy_created", resourceType: "policy", resourceId: created?.id, details: { name, tier, severity, source: "ai", prompt }, newState: { name, tier, severity, status, tags: tagsInput } });
    toast({ title: "Policy created via AI" });
    handleClose(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            {step === "input" && "Create Policy with AI"}
            {step === "loading" && "Analyzing your policy..."}
            {step === "review" && "Review Generated Policy"}
          </DialogTitle>
        </DialogHeader>

        {step === "input" && (
          <div className="space-y-4">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your policy in plain language. Example: No database should be publicly accessible unless it's explicitly tagged as a public-api endpoint"
              className="bg-secondary min-h-[120px]"
            />
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PROMPTS.map((ex) => (
                <button
                  key={ex}
                  onClick={() => setPrompt(ex)}
                  className="text-xs px-3 py-1.5 rounded-full border border-border bg-secondary hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                >
                  {ex}
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <Button onClick={handleGenerate} disabled={!prompt.trim()} className="gap-2">
                <Sparkles className="h-4 w-4" /> Generate Policy
              </Button>
            </div>
          </div>
        )}

        {step === "loading" && (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Analyzing your policy...</p>
          </div>
        )}

        {step === "review" && (
          <div className="space-y-4 max-h-[70vh] overflow-auto pr-2">
            <div className="rounded-lg border border-border bg-secondary/50 p-3">
              <p className="text-xs text-muted-foreground mb-1">Your prompt</p>
              <p className="text-sm text-foreground">{prompt}</p>
            </div>

            {reasoning && (
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 flex gap-2">
                <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <p className="text-sm text-muted-foreground">{reasoning}</p>
              </div>
            )}

            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-secondary" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="bg-secondary" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tier</Label>
                <Select value={tier} onValueChange={(v) => setTier(v as any)}>
                  <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="safety">Safety</SelectItem>
                    <SelectItem value="compliance">Compliance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Severity</Label>
                <Select value={severity} onValueChange={(v) => setSeverity(v as any)}>
                  <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Tags (comma-separated)</Label>
              <Input value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} className="bg-secondary" />
            </div>

            <div className="border border-border rounded-lg p-4 space-y-3">
              <p className="text-sm font-medium text-foreground">Rule Builder</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Resource Type</Label>
                  <Select value={resourceType} onValueChange={setResourceType}>
                    <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {RESOURCE_TYPES.map((rt) => (
                        <SelectItem key={rt} value={rt}>{rt.replace(/_/g, " ")}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Condition</Label>
                  <Select value={condition} onValueChange={setCondition}>
                    <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CONDITIONS.map((c) => (
                        <SelectItem key={c} value={c}>{c.replace(/_/g, " ")}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Operator</Label>
                  <Select value={operator} onValueChange={setOperator}>
                    <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {OPERATORS.map((o) => (
                        <SelectItem key={o} value={o}>{o.replace(/_/g, " ")}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Value</Label>
                  <Input value={ruleValue} onChange={(e) => setRuleValue(e.target.value)} className="bg-secondary" />
                </div>
              </div>
            </div>

            <EnvironmentMultiSelect
              selected={applicableEnvironments}
              onChange={setApplicableEnvironments}
            />

            <div className="flex items-center gap-3">
              <Label>Active</Label>
              <Switch checked={status === "active"} onCheckedChange={(c) => setStatus(c ? "active" : "draft")} />
            </div>

            <div className="flex gap-2 justify-between">
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setStep("input")} className="gap-1">
                  <ArrowLeft className="h-3 w-3" /> Edit & Regenerate
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleClose(false)}>Discard</Button>
              </div>
              <Button onClick={handleSave} disabled={!name}>Save Policy</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
