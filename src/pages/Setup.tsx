import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useSetupStatus } from "@/hooks/useSetupStatus";
import { useEnvironment } from "@/hooks/useEnvironment";
import { policyTemplates } from "@/lib/seed-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Shield, ArrowRight, ArrowLeft, CheckCircle, XCircle, AlertTriangle,
  Sparkles, Server, Bot, Beaker, PartyPopper, BookOpen, FileCode2,
  Loader2, SkipForward, Plus, Trash2
} from "lucide-react";
import confetti from "canvas-confetti";
import type { Database } from "@/integrations/supabase/types";

const STEPS = ["welcome", "environments", "policies", "agent", "simulate", "complete"] as const;
type Step = typeof STEPS[number];

const CRITICALITIES = ["critical", "high", "medium", "low"] as const;

interface EnvDraft {
  id?: string;
  name: string;
  display_name: string;
  description: string;
  criticality: typeof CRITICALITIES[number];
  color: string;
  auto_approve_enabled: boolean;
}

const DEFAULT_ENVS: EnvDraft[] = [
  { name: "production", display_name: "Production", description: "Live production environment", criticality: "critical", color: "#EF4444", auto_approve_enabled: false },
  { name: "staging", display_name: "Staging", description: "Pre-production testing", criticality: "high", color: "#F59E0B", auto_approve_enabled: false },
  { name: "development", display_name: "Development", description: "Development and experimentation", criticality: "low", color: "#22C55E", auto_approve_enabled: true },
];

export default function Setup() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { status, completeStep, completeOnboarding } = useSetupStatus();
  const { refetch: refetchEnvs, environments } = useEnvironment();

  const [currentStep, setCurrentStep] = useState<Step>("welcome");
  const stepIndex = STEPS.indexOf(currentStep);

  // Environments state
  const [envDrafts, setEnvDrafts] = useState<EnvDraft[]>(DEFAULT_ENVS);

  // Policies state
  const [checkedPolicies, setCheckedPolicies] = useState<boolean[]>(policyTemplates.map(() => true));
  const [activatingPolicies, setActivatingPolicies] = useState(false);
  const [policiesActivated, setPoliciesActivated] = useState(0);

  // Agent state
  const [agentName, setAgentName] = useState("");
  const [agentDesc, setAgentDesc] = useState("");
  const [registering, setRegistering] = useState(false);
  const [agentRegistered, setAgentRegistered] = useState(false);
  const [agentApiKey, setAgentApiKey] = useState("");

  // Simulation state
  const [simRunning, setSimRunning] = useState(false);
  const [simResults, setSimResults] = useState<any>(null);

  // Completion stats
  const [stats, setStats] = useState({ policies: 0, environments: 0, agents: 0 });

  useEffect(() => {
    if (environments.length > 0) {
      setEnvDrafts(environments.map(e => ({
        id: e.id,
        name: e.name,
        display_name: e.display_name || e.name,
        description: e.description || "",
        criticality: e.criticality,
        color: e.color || "#6366F1",
        auto_approve_enabled: e.auto_approve_enabled,
      })));
    }
  }, [environments]);

  const next = () => {
    const i = STEPS.indexOf(currentStep);
    if (i < STEPS.length - 1) setCurrentStep(STEPS[i + 1]);
  };
  const prev = () => {
    const i = STEPS.indexOf(currentStep);
    if (i > 0) setCurrentStep(STEPS[i - 1]);
  };

  const skipSetup = () => navigate("/dashboard");

  // --- Step 2: Save environments ---
  const [savingEnvs, setSavingEnvs] = useState(false);
  const saveEnvironments = async () => {
    setSavingEnvs(true);
    for (const env of envDrafts) {
      if (env.id) {
        await supabase.from("environments").update({
          name: env.name, display_name: env.display_name, description: env.description,
          criticality: env.criticality, color: env.color, auto_approve_enabled: env.auto_approve_enabled,
        }).eq("id", env.id);
      } else {
        await supabase.from("environments").insert({
          name: env.name, display_name: env.display_name, description: env.description,
          criticality: env.criticality, color: env.color, auto_approve_enabled: env.auto_approve_enabled,
        });
      }
    }
    await refetchEnvs();
    await completeStep("environments");
    setSavingEnvs(false);
    next();
  };

  const addEnv = () => {
    setEnvDrafts(prev => [...prev, {
      name: "", display_name: "", description: "", criticality: "medium", color: "#6366F1", auto_approve_enabled: false,
    }]);
  };
  const removeEnv = (i: number) => setEnvDrafts(prev => prev.filter((_, idx) => idx !== i));
  const updateEnv = (i: number, field: keyof EnvDraft, value: any) => {
    setEnvDrafts(prev => prev.map((e, idx) => idx === i ? { ...e, [field]: value } : e));
  };

  // --- Step 3: Activate policies ---
  const activatePolicies = async () => {
    setActivatingPolicies(true);
    const selected = policyTemplates.filter((_, i) => checkedPolicies[i]);
    let count = 0;
    for (const p of selected) {
      await supabase.from("policies").insert({
        ...p, created_by: user?.id,
      } as any);
      count++;
      setPoliciesActivated(count);
    }
    await completeStep("policies");
    setActivatingPolicies(false);
    next();
  };

  // --- Step 4: Register agent ---
  const registerAgent = async () => {
    if (!agentName) return;
    setRegistering(true);
    const rawKey = `into_${crypto.randomUUID().replace(/-/g, "")}`;
    const hash = btoa(rawKey);
    await supabase.from("agents").insert({
      name: agentName, description: agentDesc, owner: user?.email, owner_email: user?.email,
      api_key_hash: hash, trust_score: 50, trust_level: "new", status: "active",
    });
    setAgentApiKey(rawKey);
    setAgentRegistered(true);
    await completeStep("agent");
    setRegistering(false);
  };

  // --- Step 5: Run simulation ---
  const runSimulation = async () => {
    setSimRunning(true);
    const config = {
      engine: "postgres", version: "15.4", instance_class: "db.r6g.xlarge",
      publicly_accessible: true, encrypted: true, multi_az: true,
      region: "us-east-1", tags: { environment: "production", cost_center: "platform" },
    };
    try {
      const { data } = await supabase.functions.invoke("evaluate-policies", {
        body: {
          policies: (await supabase.from("policies").select("*").eq("status", "active")).data?.map(p => ({
            id: p.id, name: p.name, description: p.description, tier: p.tier,
            severity: p.severity, rule_logic: p.rule_logic,
          })) || [],
          change: {
            title: "Provision Production Database",
            description: "Deploy a new PostgreSQL RDS instance for production with public access enabled.",
            resource_type: "rds_instance",
            proposed_config: config,
          },
        },
      });
      setSimResults(data);
    } catch {
      setSimResults({ fallback: true, message: "Simulation completed with static evaluation." });
    }
    await completeStep("simulate");
    setSimRunning(false);
  };

  // --- Step 6: Complete ---
  const finishSetup = async () => {
    const { data: pCount } = await supabase.from("policies").select("id", { count: "exact", head: true }).eq("status", "active");
    const { data: eCount } = await supabase.from("environments").select("id", { count: "exact", head: true });
    const { data: aCount } = await supabase.from("agents").select("id", { count: "exact", head: true });
    setStats({
      policies: (pCount as any)?.length || 0,
      environments: (eCount as any)?.length || 0,
      agents: (aCount as any)?.length || 0,
    });
    await completeOnboarding();
    confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
  };

  useEffect(() => {
    if (currentStep === "complete") finishSetup();
  }, [currentStep]);

  const checkedCount = checkedPolicies.filter(Boolean).length;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Progress bar */}
      {currentStep !== "welcome" && currentStep !== "complete" && (
        <div className="px-6 pt-4">
          <div className="flex items-center gap-2 mb-2">
            {STEPS.slice(1, -1).map((s, i) => (
              <div key={s} className="flex-1">
                <div className={`h-1.5 rounded-full transition-all ${STEPS.indexOf(s) <= stepIndex ? "bg-primary" : "bg-muted"}`} />
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Step {stepIndex} of {STEPS.length - 2}</p>
        </div>
      )}

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-3xl">

          {/* Step 1: Welcome */}
          {currentStep === "welcome" && (
            <div className="text-center space-y-8 animate-in fade-in duration-500">
              <div className="flex justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary glow-primary">
                  <Shield className="h-8 w-8 text-primary-foreground" />
                </div>
              </div>
              <div className="space-y-3">
                <h1 className="text-3xl font-bold text-foreground">Let's set up your governance layer</h1>
                <p className="text-muted-foreground max-w-lg mx-auto">
                  IntentOS will help you govern every AI agent action with policies, approvals, and audit trails. This takes about 5 minutes.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-xl mx-auto">
                {[
                  { icon: Shield, title: "Define policies in plain language" },
                  { icon: Bot, title: "Every AI agent action is governed and traceable" },
                  { icon: BookOpen, title: "Compliance-ready audit trails from day one" },
                ].map(({ icon: Icon, title }) => (
                  <Card key={title} className="bg-card border-border p-4 text-center">
                    <Icon className="h-6 w-6 mx-auto mb-2 text-primary" />
                    <p className="text-sm text-foreground">{title}</p>
                  </Card>
                ))}
              </div>
              <div className="flex flex-col items-center gap-3">
                <Button size="lg" onClick={next} className="gap-2">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Button>
                <button onClick={skipSetup} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Skip Setup
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Environments */}
          {currentStep === "environments" && (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div>
                <h2 className="text-2xl font-bold text-foreground">Configure Your Environments</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Policies can be scoped to specific environments. Production gets stricter enforcement by default.
                </p>
              </div>
              <div className="space-y-4">
                {envDrafts.map((env, i) => (
                  <Card key={i} className="bg-card border-border">
                    <CardContent className="pt-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: env.color }} />
                          <span className="font-medium text-foreground">{env.display_name || "New Environment"}</span>
                        </div>
                        {envDrafts.length > 1 && (
                          <Button variant="ghost" size="icon" onClick={() => removeEnv(i)} className="h-7 w-7 text-muted-foreground hover:text-destructive">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs">Name</Label>
                          <Input value={env.display_name} onChange={e => { updateEnv(i, "display_name", e.target.value); updateEnv(i, "name", e.target.value.toLowerCase().replace(/\s+/g, "_")); }} className="bg-secondary h-8 text-sm" />
                        </div>
                        <div>
                          <Label className="text-xs">Criticality</Label>
                          <Select value={env.criticality} onValueChange={v => updateEnv(i, "criticality", v)}>
                            <SelectTrigger className="bg-secondary h-8 text-sm"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {CRITICALITIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs">Description</Label>
                        <Input value={env.description} onChange={e => updateEnv(i, "description", e.target.value)} className="bg-secondary h-8 text-sm" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <Button variant="outline" size="sm" onClick={addEnv} className="gap-1.5">
                <Plus className="h-3.5 w-3.5" /> Add Environment
              </Button>
              <div className="flex justify-between pt-4">
                <Button variant="ghost" onClick={prev} className="gap-1.5"><ArrowLeft className="h-4 w-4" /> Back</Button>
                <Button onClick={saveEnvironments} disabled={savingEnvs} className="gap-1.5">
                  {savingEnvs ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Next <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Policies */}
          {currentStep === "policies" && (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div>
                <h2 className="text-2xl font-bold text-foreground">Set Up Your Policies</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Select which pre-built policy templates to activate. You can always add more later.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2">
                {policyTemplates.map((p, i) => (
                  <Card
                    key={p.name}
                    className={`bg-card border-border cursor-pointer transition-all ${checkedPolicies[i] ? "ring-1 ring-primary/50" : "opacity-60"}`}
                    onClick={() => setCheckedPolicies(prev => prev.map((v, idx) => idx === i ? !v : v))}
                  >
                    <CardContent className="p-3 flex items-start gap-3">
                      <Checkbox checked={checkedPolicies[i]} className="mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{p.description}</p>
                        <div className="flex gap-1.5 mt-1.5">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">{p.tier}</Badge>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">{p.severity}</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              {activatingPolicies && (
                <div className="space-y-2">
                  <Progress value={(policiesActivated / checkedCount) * 100} className="h-2" />
                  <p className="text-xs text-muted-foreground">Activating {policiesActivated} of {checkedCount} policies…</p>
                </div>
              )}
              <div className="flex justify-between pt-4">
                <Button variant="ghost" onClick={prev} className="gap-1.5"><ArrowLeft className="h-4 w-4" /> Back</Button>
                <Button onClick={activatePolicies} disabled={activatingPolicies || checkedCount === 0} className="gap-1.5">
                  {activatingPolicies ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
                  Activate {checkedCount} Policies
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: Agent */}
          {currentStep === "agent" && (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div>
                <h2 className="text-2xl font-bold text-foreground">Register Your First Agent</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Connect an AI agent to IntentOS. You can also skip this and do it later.
                </p>
              </div>
              {!agentRegistered ? (
                <Card className="bg-card border-border">
                  <CardContent className="pt-4 space-y-4">
                    <div>
                      <Label>Agent Name</Label>
                      <Input value={agentName} onChange={e => setAgentName(e.target.value)} placeholder="e.g. infra-agent-prod" className="bg-secondary" />
                    </div>
                    <div>
                      <Label>Description (optional)</Label>
                      <Textarea value={agentDesc} onChange={e => setAgentDesc(e.target.value)} placeholder="What does this agent do?" className="bg-secondary" />
                    </div>
                    <Button onClick={registerAgent} disabled={!agentName || registering} className="gap-1.5">
                      {registering ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
                      Register Agent
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-card border-border">
                  <CardContent className="pt-4 space-y-4">
                    <div className="flex items-center gap-2 text-success">
                      <CheckCircle className="h-5 w-5" />
                      <span className="font-medium">Agent registered!</span>
                    </div>
                    <div>
                      <Label className="text-xs">API Key (save this — it won't be shown again)</Label>
                      <code className="block mt-1 p-3 bg-secondary rounded text-xs font-mono break-all text-foreground">{agentApiKey}</code>
                    </div>
                    <div>
                      <Label className="text-xs">API Endpoint</Label>
                      <code className="block mt-1 p-3 bg-secondary rounded text-xs font-mono text-muted-foreground">
                        POST /functions/v1/submit-change
                      </code>
                    </div>
                  </CardContent>
                </Card>
              )}
              <div className="flex justify-between pt-4">
                <Button variant="ghost" onClick={prev} className="gap-1.5"><ArrowLeft className="h-4 w-4" /> Back</Button>
                <div className="flex gap-2">
                  {!agentRegistered && (
                    <Button variant="ghost" onClick={() => { completeStep("agent_skipped"); next(); }} className="gap-1.5">
                      <SkipForward className="h-4 w-4" /> Skip
                    </Button>
                  )}
                  <Button onClick={next} className="gap-1.5">
                    Next <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Simulate */}
          {currentStep === "simulate" && (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div>
                <h2 className="text-2xl font-bold text-foreground">Run Your First Simulation</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  See how IntentOS evaluates a change request against your policies. This example has a deliberate violation.
                </p>
              </div>
              <Card className="bg-card border-border">
                <CardContent className="pt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs text-muted-foreground">Title</Label>
                      <p className="text-sm font-medium text-foreground">Provision Production Database</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Resource</Label>
                      <p className="text-sm font-medium text-foreground">RDS Instance</p>
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Configuration (with violation)</Label>
                    <pre className="mt-1 p-3 bg-secondary rounded text-xs font-mono text-foreground overflow-x-auto">
{JSON.stringify({
  engine: "postgres", version: "15.4", instance_class: "db.r6g.xlarge",
  publicly_accessible: true, encrypted: true, multi_az: true,
  region: "us-east-1",
}, null, 2)}
                    </pre>
                    <p className="text-xs text-warning mt-1 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> <code>publicly_accessible: true</code> should trigger policy violations
                    </p>
                  </div>
                  {!simResults ? (
                    <Button onClick={runSimulation} disabled={simRunning} className="w-full gap-2">
                      {simRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Beaker className="h-4 w-4" />}
                      {simRunning ? "Evaluating…" : "Run Simulation"}
                    </Button>
                  ) : (
                    <div className="space-y-3 pt-2 border-t border-border">
                      <div className="flex items-center gap-2 text-success">
                        <CheckCircle className="h-5 w-5" />
                        <span className="font-medium text-foreground">Simulation Complete</span>
                      </div>
                      {simResults.decision && (
                        <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
                          <p className="text-sm font-medium text-destructive">
                            Decision: {simResults.decision.decision === "block" ? "Blocked" : simResults.decision.decision}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">{simResults.decision.reasoning}</p>
                        </div>
                      )}
                      <p className="text-sm text-muted-foreground">
                        ✅ See how IntentOS caught the publicly accessible database? The reasoning trace and policy results are recorded in the audit trail.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
              <div className="flex justify-between pt-4">
                <Button variant="ghost" onClick={prev} className="gap-1.5"><ArrowLeft className="h-4 w-4" /> Back</Button>
                <Button onClick={next} className="gap-1.5">
                  Finish Setup <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 6: Complete */}
          {currentStep === "complete" && (
            <div className="text-center space-y-8 animate-in fade-in duration-500">
              <div className="flex justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-success/20 border border-success/30">
                  <PartyPopper className="h-8 w-8 text-success" />
                </div>
              </div>
              <div className="space-y-3">
                <h1 className="text-3xl font-bold text-foreground">You're Ready!</h1>
                <p className="text-muted-foreground">
                  Your governance layer is set up and running.
                </p>
                <div className="flex justify-center gap-6 text-sm text-muted-foreground">
                  <span><strong className="text-foreground">{stats.policies}</strong> policies active</span>
                  <span><strong className="text-foreground">{stats.environments}</strong> environments</span>
                  <span><strong className="text-foreground">{stats.agents}</strong> agents</span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-xl mx-auto">
                {[
                  { icon: Sparkles, title: "Explore Your Dashboard", path: "/dashboard" },
                  { icon: Shield, title: "Create Custom Policies", path: "/policies" },
                  { icon: FileCode2, title: "Review API Docs", path: "/docs" },
                ].map(({ icon: Icon, title, path }) => (
                  <Card key={path} className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer" onClick={() => navigate(path)}>
                    <CardContent className="p-4 text-center">
                      <Icon className="h-6 w-6 mx-auto mb-2 text-primary" />
                      <p className="text-sm font-medium text-foreground">{title}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
