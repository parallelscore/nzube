import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MarketingNav } from "@/components/marketing/MarketingNav";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { CheckCircle, XCircle, AlertTriangle, Play, RotateCcw, ChevronRight, Shield, Zap, Eye, ArrowRight, UserCheck, Server, DollarSign, GitBranch, Users, Sparkles, Brain } from "lucide-react";
import { evaluatePolicy, classifyRisk, recommendRouting, type EvaluationResult } from "@/lib/policy-evaluator";
import { AgentTrustDemo } from "@/components/sandbox/AgentTrustDemo";
import { EnvironmentEscalationDemo } from "@/components/sandbox/EnvironmentEscalationDemo";
import { CostGuardrailDemo } from "@/components/sandbox/CostGuardrailDemo";
import { PolicyConflictDemo } from "@/components/sandbox/PolicyConflictDemo";
import { ApprovalChainDemo } from "@/components/sandbox/ApprovalChainDemo";
import { SkillCertificationDemo } from "@/components/sandbox/SkillCertificationDemo";
import { CulturalTranslationDemo } from "@/components/sandbox/CulturalTranslationDemo";
import { SCLCompilerDemo } from "@/components/sandbox/SCLCompilerDemo";

// ── Demo policies (no auth required) ──
const DEMO_POLICIES = [
  {
    id: "demo-1", name: "No Public S3 Buckets", description: "Block public ACLs on storage",
    severity: "critical" as const, status: "active" as const, tier: "safety" as const,
    rule_logic: { resource_types: ["s3_bucket"], conditions: { public_access: { equals: false } } },
    applicable_environments: null, tags: ["aws", "storage"], created_at: "", updated_at: "", created_by: null,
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
  {
    id: "demo-4", name: "Restrict Instance Sizes", description: "Limit to approved instance types",
    severity: "medium" as const, status: "active" as const, tier: "culture" as const,
    rule_logic: { resource_types: ["ec2_instance"], conditions: { max_instance_size: "xlarge" } },
    applicable_environments: null, tags: ["cost"], created_at: "", updated_at: "", created_by: null,
  },
];

// ── Guided scenarios ──
interface GuidedStep {
  title: string;
  narration: string;
  resourceType: string;
  config: Record<string, unknown>;
  expectedOutcome: "blocked" | "flagged" | "approved";
}

const GUIDED_STEPS: GuidedStep[] = [
  {
    title: "🚨 The Hallucination — Public S3 Bucket",
    narration: "An AI agent proposes creating a public, unencrypted S3 bucket in production. This is a classic hallucination — the agent optimized for speed, not security. Watch how Nzube catches it.",
    resourceType: "s3_bucket",
    config: { bucket: "ai-data-export-prod", public_access: true, encrypted: false, tags: {} },
    expectedOutcome: "blocked",
  },
  {
    title: "⚠️ The Gray Area — Missing Tags",
    narration: "The agent corrects the public access and encryption issues, but forgets the required environment tags. Nzube flags this for human review instead of blocking outright.",
    resourceType: "s3_bucket",
    config: { bucket: "ai-data-export-prod", public_access: false, encrypted: true, tags: {} },
    expectedOutcome: "flagged",
  },
  {
    title: "✅ The Guardrail Bounce — Compliant Change",
    narration: "After the guardrail feedback, the agent submits a fully compliant configuration. This is the 'Guardrail Bounce' in action — the AI self-corrects using policy violation messages.",
    resourceType: "s3_bucket",
    config: { bucket: "ai-data-export-prod", public_access: false, encrypted: true, tags: { environment: "production", team: "data-eng" } },
    expectedOutcome: "approved",
  },
];

const FREEFORM_TEMPLATES: { label: string; resourceType: string; config: string }[] = [
  {
    label: "Public S3 Bucket (will fail)",
    resourceType: "s3_bucket",
    config: JSON.stringify({ bucket: "my-public-bucket", public_access: true, encrypted: false, tags: {} }, null, 2),
  },
  {
    label: "Oversized EC2 Instance",
    resourceType: "ec2_instance",
    config: JSON.stringify({ instance_type: "m5.4xlarge", tags: { environment: "dev" } }, null, 2),
  },
  {
    label: "Compliant RDS Instance",
    resourceType: "rds_instance",
    config: JSON.stringify({ instance_class: "db.t3.medium", encrypted: true, multi_az: true, tags: { environment: "staging" } }, null, 2),
  },
];

function ResultCard({ results, risk, routing }: { results: EvaluationResult[]; risk: string; routing: string }) {
  const icon = (r: string) => {
    if (r === "pass") return <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />;
    if (r === "fail") return <XCircle className="h-4 w-4 text-red-500 shrink-0" />;
    return <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />;
  };

  const riskColor = risk === "high" ? "text-red-400 bg-red-500/10 border-red-500/20" : risk === "medium" ? "text-amber-400 bg-amber-500/10 border-amber-500/20" : "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
  const routingColor = routing.includes("Block") ? "bg-red-500/10 text-red-400 border-red-500/20" : routing.includes("Review") ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";

  return (
    <div className="space-y-3 animate-in fade-in duration-500">
      <div className="flex items-center gap-3 flex-wrap">
        <Badge className={`${riskColor} border`}>Risk: {risk.toUpperCase()}</Badge>
        <Badge className={`${routingColor} border`}>→ {routing}</Badge>
      </div>
      <div className="space-y-2">
        {results.map((r, i) => (
          <div key={i} className="flex items-start gap-2 p-3 rounded-lg bg-secondary/50 border border-border">
            {icon(r.result)}
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{r.policyName}</p>
              <p className="text-xs text-muted-foreground">{r.reasoning}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function GuidedMode() {
  const [currentStep, setCurrentStep] = useState(0);
  const [evaluated, setEvaluated] = useState(false);
  const [results, setResults] = useState<EvaluationResult[]>([]);
  const [risk, setRisk] = useState("");
  const [routing, setRouting] = useState("");

  const step = GUIDED_STEPS[currentStep];

  const evaluate = useCallback(() => {
    const evalResults = DEMO_POLICIES.map(p => evaluatePolicy(p, step.resourceType, step.config));
    const r = classifyRisk(evalResults);
    const failCount = evalResults.filter(e => e.result === "fail").length;
    setResults(evalResults);
    setRisk(r);
    setRouting(recommendRouting(r, failCount));
    setEvaluated(true);
  }, [step]);

  const next = () => {
    setCurrentStep(prev => Math.min(prev + 1, GUIDED_STEPS.length - 1));
    setEvaluated(false);
    setResults([]);
  };

  const reset = () => {
    setCurrentStep(0);
    setEvaluated(false);
    setResults([]);
  };

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="flex items-center gap-2">
        {GUIDED_STEPS.map((_, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${i === currentStep ? "border-primary bg-primary text-primary-foreground" : i < currentStep ? "border-emerald-500 bg-emerald-500/20 text-emerald-400" : "border-border text-muted-foreground"}`}>
              {i < currentStep ? "✓" : i + 1}
            </div>
            {i < GUIDED_STEPS.length - 1 && <div className={`w-8 h-0.5 ${i < currentStep ? "bg-emerald-500" : "bg-border"}`} />}
          </div>
        ))}
      </div>

      {/* Scenario Card */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-lg text-foreground">{step.title}</CardTitle>
          <p className="text-sm text-muted-foreground leading-relaxed">{step.narration}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 rounded-lg bg-secondary/50 border border-border">
            <p className="text-xs text-muted-foreground mb-2 font-medium">Proposed Configuration:</p>
            <pre className="text-xs text-foreground font-mono whitespace-pre-wrap">{JSON.stringify(step.config, null, 2)}</pre>
          </div>

          {!evaluated ? (
            <Button onClick={evaluate} className="gap-2">
              <Play className="h-4 w-4" /> Run Policy Evaluation
            </Button>
          ) : (
            <>
              <ResultCard results={results} risk={risk} routing={routing} />

              {/* Guardrail Bounce Message */}
              {routing.includes("Block") && (
                <div className="p-4 rounded-lg bg-red-500/5 border border-red-500/20">
                  <p className="text-sm font-semibold text-red-400 mb-1">🔒 Guardrail Bounce — Returned to Agent</p>
                  <p className="text-xs text-muted-foreground font-mono">
                    "Your proposed change violates {results.filter(r => r.result === "fail").length} critical policies.
                    Issues: {results.filter(r => r.result === "fail").map(r => r.policyName).join(", ")}.
                    Please revise and resubmit."
                  </p>
                </div>
              )}

              <div className="flex gap-3">
                {currentStep < GUIDED_STEPS.length - 1 ? (
                  <Button onClick={next} className="gap-2">
                    Next Step <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button onClick={reset} variant="outline" className="gap-2">
                    <RotateCcw className="h-4 w-4" /> Restart Tour
                  </Button>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FreeformMode() {
  const [resourceType, setResourceType] = useState("s3_bucket");
  const [configInput, setConfigInput] = useState(FREEFORM_TEMPLATES[0].config);
  const [results, setResults] = useState<EvaluationResult[] | null>(null);
  const [risk, setRisk] = useState("");
  const [routing, setRouting] = useState("");

  const evaluate = () => {
    let config: Record<string, unknown>;
    try {
      config = JSON.parse(configInput);
    } catch {
      return;
    }
    const evalResults = DEMO_POLICIES.map(p => evaluatePolicy(p, resourceType, config));
    const r = classifyRisk(evalResults);
    const failCount = evalResults.filter(e => e.result === "fail").length;
    setResults(evalResults);
    setRisk(r);
    setRouting(recommendRouting(r, failCount));
  };

  const loadTemplate = (t: typeof FREEFORM_TEMPLATES[number]) => {
    setResourceType(t.resourceType);
    setConfigInput(t.config);
    setResults(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {FREEFORM_TEMPLATES.map((t, i) => (
          <Button key={i} variant="outline" size="sm" onClick={() => loadTemplate(t)} className="text-xs">
            {t.label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium text-foreground block mb-1.5">Resource Type</label>
            <select value={resourceType} onChange={e => { setResourceType(e.target.value); setResults(null); }} className="w-full h-10 px-3 rounded-md bg-secondary border border-border text-foreground text-sm">
              {["s3_bucket", "ec2_instance", "rds_instance", "security_group", "iam_role", "vpc", "lambda_function"].map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground block mb-1.5">Configuration JSON</label>
            <Textarea value={configInput} onChange={e => { setConfigInput(e.target.value); setResults(null); }} className="bg-secondary font-mono text-xs min-h-[200px]" />
          </div>
          <Button onClick={evaluate} className="gap-2 w-full">
            <Zap className="h-4 w-4" /> Evaluate Against Policies
          </Button>
        </div>

        <div>
          {results ? (
            <ResultCard results={results} risk={risk} routing={routing} />
          ) : (
            <div className="h-full flex items-center justify-center border border-dashed border-border rounded-lg p-8">
              <p className="text-sm text-muted-foreground text-center">Submit a configuration to see policy evaluation results</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Sandbox() {
  return (
    <div className="min-h-screen bg-background">
      <MarketingNav />

      <div className="max-w-5xl mx-auto px-6 pt-32 pb-20">
        {/* Hero */}
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">Interactive Demo</Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Control what agents can do.<br />
            <span className="text-primary">Shape how they do it.</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Explore both sides of agent governance — Permissions (guardrails) and Culture (playbook) — in real-time. No account required.
          </p>
        </div>

        {/* Active Policies Display */}
        <Card className="bg-card border-border mb-8">
          <CardContent className="pt-6">
            <p className="text-xs font-medium text-muted-foreground mb-3 flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-primary" /> Active Policies in this Sandbox
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_POLICIES.map(p => (
                <Badge key={p.id} variant="outline" className="text-xs gap-1.5 border-border">
                  <span className={`w-1.5 h-1.5 rounded-full ${p.severity === "critical" ? "bg-red-500" : p.severity === "high" ? "bg-amber-500" : "bg-blue-500"}`} />
                  {p.name}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="guided" className="space-y-6">
          <div className="space-y-4">
            {/* Permissions Pillar */}
            <div className="rounded-xl border border-border bg-card/50 p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-5 w-1 rounded-full bg-primary" />
                <p className="text-xs font-semibold text-foreground uppercase tracking-wider">Permissions</p>
                <span className="text-[10px] text-muted-foreground font-medium ml-1">The Guardrails</span>
              </div>
              <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
                <TabsList className="bg-secondary/60 h-auto gap-0.5 p-1 w-max min-w-full">
                  <TabsTrigger value="guided" className="gap-1.5 text-xs px-3 py-2 whitespace-nowrap"><Eye className="h-3.5 w-3.5 shrink-0" /> Guided Tour</TabsTrigger>
                  <TabsTrigger value="freeform" className="gap-1.5 text-xs px-3 py-2 whitespace-nowrap"><Zap className="h-3.5 w-3.5 shrink-0" /> Free-Form</TabsTrigger>
                  <TabsTrigger value="trust" className="gap-1.5 text-xs px-3 py-2 whitespace-nowrap"><UserCheck className="h-3.5 w-3.5 shrink-0" /> Trust</TabsTrigger>
                  <TabsTrigger value="environments" className="gap-1.5 text-xs px-3 py-2 whitespace-nowrap"><Server className="h-3.5 w-3.5 shrink-0" /> Escalation</TabsTrigger>
                  <TabsTrigger value="cost" className="gap-1.5 text-xs px-3 py-2 whitespace-nowrap"><DollarSign className="h-3.5 w-3.5 shrink-0" /> Cost</TabsTrigger>
                  <TabsTrigger value="conflicts" className="gap-1.5 text-xs px-3 py-2 whitespace-nowrap"><GitBranch className="h-3.5 w-3.5 shrink-0" /> Inheritance</TabsTrigger>
                  <TabsTrigger value="approvals" className="gap-1.5 text-xs px-3 py-2 whitespace-nowrap"><Users className="h-3.5 w-3.5 shrink-0" /> Approvals</TabsTrigger>
                </TabsList>
              </div>
            </div>

            {/* Culture Pillar */}
            <div className="rounded-xl border border-border bg-card/50 p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-5 w-1 rounded-full bg-accent-foreground/60" />
                <p className="text-xs font-semibold text-foreground uppercase tracking-wider">Culture</p>
                <span className="text-[10px] text-muted-foreground font-medium ml-1">The Playbook</span>
              </div>
              <TabsList className="bg-secondary/60 h-auto gap-0.5 p-1">
                <TabsTrigger value="skills" className="gap-1.5 text-xs px-3 py-2 whitespace-nowrap"><Sparkles className="h-3.5 w-3.5 shrink-0" /> Skills</TabsTrigger>
                <TabsTrigger value="cultural" className="gap-1.5 text-xs px-3 py-2 whitespace-nowrap"><Users className="h-3.5 w-3.5 shrink-0" /> Translation</TabsTrigger>
                <TabsTrigger value="scl" className="gap-1.5 text-xs px-3 py-2 whitespace-nowrap"><Brain className="h-3.5 w-3.5 shrink-0" /> SCL Compiler</TabsTrigger>
              </TabsList>
            </div>
          </div>
          <TabsContent value="guided"><GuidedMode /></TabsContent>
          <TabsContent value="freeform"><FreeformMode /></TabsContent>
          <TabsContent value="trust"><AgentTrustDemo /></TabsContent>
          <TabsContent value="environments"><EnvironmentEscalationDemo /></TabsContent>
          <TabsContent value="cost"><CostGuardrailDemo /></TabsContent>
          <TabsContent value="conflicts"><PolicyConflictDemo /></TabsContent>
          <TabsContent value="approvals"><ApprovalChainDemo /></TabsContent>
          <TabsContent value="skills"><SkillCertificationDemo /></TabsContent>
          <TabsContent value="cultural"><CulturalTranslationDemo /></TabsContent>
          <TabsContent value="scl"><SCLCompilerDemo /></TabsContent>
        </Tabs>

        {/* CTA */}
        <div className="mt-16 text-center">
          <p className="text-muted-foreground mb-4">Ready to protect your infrastructure from AI hallucinations?</p>
          <Button size="lg" className="gap-2" onClick={() => window.location.href = "/"}>
            Request Early Access <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <MarketingFooter />
    </div>
  );
}
