import { useEffect, useState, useMemo } from "react";
import { ContextualTip } from "@/components/ContextualTip";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/audit";
import { useTableControls } from "@/hooks/useTableControls";
import { useAuth } from "@/hooks/useAuth";
import { useEnvironment } from "@/hooks/useEnvironment";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { StatusBadge } from "@/components/StatusBadge";
import { TrustScoreGauge } from "@/components/TrustScoreGauge";
import { useToast } from "@/hooks/use-toast";
import {
  Bot, Search, Plus, Users, Activity, ShieldAlert, TrendingUp, TrendingDown,
  Copy, AlertTriangle, CheckCircle, Ban, RefreshCw, ArrowUp, ArrowDown, Download,
  Fingerprint, Send, ShieldCheck,
} from "lucide-react";
import { TablePagination } from "@/components/TablePagination";
import { AgentBudgetCard } from "@/components/AgentBudgetCard";
import { exportToCSV } from "@/lib/export-utils";
import { agentSchema } from "@/lib/validation-schemas";
import { formatDistanceToNow, subDays } from "date-fns";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

const RESOURCE_TYPES = [
  "ec2_instance", "s3_bucket", "rds_instance", "security_group",
  "iam_role", "vpc", "lambda_function", "ecs_service", "load_balancer",
  "github_repository", "github_branch_protection", "github_action",
  "k8s_deployment", "k8s_pod", "k8s_service", "k8s_namespace",
  "stripe_api_key", "stripe_webhook", "stripe_refund",
];

const RESOURCE_LABELS: Record<string, string> = {
  ec2_instance: "EC2 Instance", s3_bucket: "S3 Bucket", rds_instance: "RDS Instance",
  security_group: "Security Group", iam_role: "IAM Role", vpc: "VPC",
  lambda_function: "Lambda Function", ecs_service: "ECS Service", load_balancer: "Load Balancer",
  github_repository: "GitHub Repo", github_branch_protection: "Branch Protection", github_action: "GitHub Action",
  k8s_deployment: "K8s Deployment", k8s_pod: "K8s Pod", k8s_service: "K8s Service", k8s_namespace: "K8s Namespace",
  stripe_api_key: "Stripe API Key", stripe_webhook: "Stripe Webhook", stripe_refund: "Stripe Refund",
};

interface Agent {
  id: string;
  name: string;
  description: string | null;
  owner: string | null;
  owner_email: string | null;
  authorized_resources: string[] | null;
  trust_level: "new" | "trusted" | "restricted";
  status: "active" | "inactive" | "suspended";
  api_key_hash: string | null;
  total_requests: number;
  total_approved: number;
  total_blocked: number;
  total_violations: number;
  last_active_at: string | null;
  created_at: string;
  updated_at: string;
  trust_score: number;
  trust_score_history: any[];
  auto_trust_enabled: boolean;
  daily_budget_cents: number;
  budget_used_today_cents: number;
  budget_reset_at: string;
}

function TrustBadge({ level }: { level: string }) {
  const colors: Record<string, string> = {
    trusted: "bg-success/10 text-success border-success/30",
    new: "bg-warning/10 text-warning border-warning/30",
    restricted: "bg-destructive/10 text-destructive border-destructive/30",
  };
  return (
    <Badge variant="outline" className={`text-xs ${colors[level] || ""}`}>
      {level}
    </Badge>
  );
}

function TrustScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? "bg-success" : score >= 40 ? "bg-warning" : "bg-destructive";
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-foreground font-medium w-8">{score}</span>
      <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden max-w-[60px]">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

function getTrend(history: any[]): "up" | "down" | "flat" {
  if (!history || history.length < 2) return "flat";
  const sevenDaysAgo = subDays(new Date(), 7).toISOString();
  const recentEntries = history.filter((h: any) => h.timestamp > sevenDaysAgo);
  if (recentEntries.length < 2) return "flat";
  const first = recentEntries[0].score;
  const last = recentEntries[recentEntries.length - 1].score;
  if (last > first) return "up";
  if (last < first) return "down";
  return "flat";
}

// ─── Register Agent Modal ───────────────────────────────────────
function RegisterAgentModal({
  open, onOpenChange, onSaved, isAdmin,
}: {
  open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void; isAdmin: boolean;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [owner, setOwner] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [resources, setResources] = useState<string[]>([]);
  const [authorizedEnvs, setAuthorizedEnvs] = useState<string[]>([]);
  const [trustLevel, setTrustLevel] = useState<"new" | "trusted">("new");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { environments } = useEnvironment();

  const toggleResource = (r: string) => {
    setResources((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]));
  };

  const handleSave = async () => {
    const validation = agentSchema.safeParse({ name, description, owner, ownerEmail, trustLevel });
    if (!validation.success) {
      toast({ title: "Validation Error", description: validation.error.errors[0]?.message || "Invalid input", variant: "destructive" });
      return;
    }
    setSaving(true);
    const apiKey = crypto.randomUUID();
    const encoder = new TextEncoder();
    const data = encoder.encode(apiKey);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

    const { error } = await supabase.from("agents").insert({
      name, description, owner, owner_email: ownerEmail,
      authorized_resources: resources, authorized_environments: authorizedEnvs,
      trust_level: trustLevel, api_key_hash: hashHex,
    } as any);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      setSaving(false);
      return;
    }

    await logAuditEvent({ action: "agent_registered", resourceType: "agent", details: { name, owner, trustLevel, authorizedResources: resources } });
    setGeneratedKey(apiKey);
    setSaving(false);
    onSaved();
  };

  const handleClose = (o: boolean) => {
    if (!o) {
      setName(""); setDescription(""); setOwner(""); setOwnerEmail("");
      setResources([]); setAuthorizedEnvs([]); setTrustLevel("new"); setGeneratedKey(null);
    }
    onOpenChange(o);
  };

  const copyKey = () => {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey);
      toast({ title: "Copied to clipboard" });
    }
  };

  if (generatedKey) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-success" /> Agent Registered
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 flex gap-2">
              <AlertTriangle className="h-4 w-4 text-warning mt-0.5 shrink-0" />
              <p className="text-sm text-muted-foreground">Save this key now. It cannot be retrieved later.</p>
            </div>
            <div className="flex items-center gap-2">
              <Input value={generatedKey} readOnly className="bg-secondary font-mono text-xs" />
              <Button variant="outline" size="icon" onClick={copyKey}><Copy className="h-4 w-4" /></Button>
            </div>
            <Button className="w-full" onClick={() => handleClose(false)}>Done</Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg bg-card border-border">
        <DialogHeader><DialogTitle>Register Agent</DialogTitle></DialogHeader>
        <div className="space-y-4 max-h-[70vh] overflow-auto pr-2">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="infra-agent-prod" className="bg-secondary" />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does this agent do?" className="bg-secondary" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Owner</Label>
              <Input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Platform Team" className="bg-secondary" />
            </div>
            <div className="space-y-2">
              <Label>Owner Email</Label>
              <Input type="email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} placeholder="team@company.com" className="bg-secondary" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Authorized Resources</Label>
            <div className="grid grid-cols-2 gap-2">
              {RESOURCE_TYPES.map((r) => (
                <label key={r} className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                  <Checkbox checked={resources.includes(r)} onCheckedChange={() => toggleResource(r)} />
                  {RESOURCE_LABELS[r]}
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Authorized Environments</Label>
            <div className="grid grid-cols-2 gap-2">
              {environments.map((env) => (
                <label key={env.id} className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                  <Checkbox
                    checked={authorizedEnvs.includes(env.id)}
                    onCheckedChange={() => setAuthorizedEnvs((prev) => prev.includes(env.id) ? prev.filter((x) => x !== env.id) : [...prev, env.id])}
                  />
                  <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: env.color || "#6366F1" }} />
                  {env.display_name || env.name}
                </label>
              ))}
            </div>
            {authorizedEnvs.length === 0 && (
              <p className="text-xs text-muted-foreground italic">All environments (no restriction)</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>Trust Level</Label>
            <RadioGroup value={trustLevel} onValueChange={(v) => setTrustLevel(v as any)} className="flex gap-4">
              <div className="flex items-center gap-2">
                <RadioGroupItem value="new" id="tl-new" />
                <Label htmlFor="tl-new">New</Label>
              </div>
              {isAdmin && (
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="trusted" id="tl-trusted" />
                  <Label htmlFor="tl-trusted">Trusted</Label>
                </div>
              )}
            </RadioGroup>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => handleClose(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!name || saving}>Register</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Agent Detail Panel ─────────────────────────────────────────
function AgentDetailPanel({
  agent, open, onOpenChange, isAdmin, onRefresh,
}: {
  agent: Agent | null; open: boolean; onOpenChange: (o: boolean) => void; isAdmin: boolean; onRefresh: () => void;
}) {
  const [recentCRs, setRecentCRs] = useState<any[]>([]);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideLevel, setOverrideLevel] = useState<string>("new");
  const [overrideReason, setOverrideReason] = useState("");
  const [didDoc, setDidDoc] = useState<any>(null);
  const [didLoading, setDidLoading] = useState(false);
  const [credentials, setCredentials] = useState<any[]>([]);
  const [loanDialogOpen, setLoanDialogOpen] = useState(false);
  const [loanTargetEnv, setLoanTargetEnv] = useState<string>("");
  const [loanSourceEnv, setLoanSourceEnv] = useState<string>("");
  const [loanExpiry, setLoanExpiry] = useState("24");
  const { environments } = useEnvironment();
  const { toast } = useToast();

  useEffect(() => {
    if (agent && open) {
      supabase
        .from("change_requests")
        .select("id, title, status, risk_level, created_at")
        .eq("agent_name", agent.name)
        .order("created_at", { ascending: false })
        .limit(10)
        .then(({ data }) => setRecentCRs(data || []));

      // Fetch DID document
      supabase
        .from("agent_did_documents")
        .select("*")
        .eq("agent_id", agent.id)
        .single()
        .then(({ data }) => {
          setDidDoc(data);
        });

      // Fetch VCs
      supabase
        .from("verifiable_credentials")
        .select("*")
        .eq("agent_id", agent.id)
        .eq("status", "active")
        .then(({ data }) => setCredentials(data || []));
    }
  }, [agent, open]);

  if (!agent) return null;

  const approvalRate = agent.total_requests > 0
    ? Math.round((agent.total_approved / agent.total_requests) * 100)
    : 0;

  const history = agent.trust_score_history || [];
  const historyChartData = history.slice(-30).map((h: any, i: number) => ({
    idx: i,
    score: h.score,
    date: new Date(h.timestamp).toLocaleDateString(),
  }));

  const lastEvents = history.slice(-10).reverse();

  const handleSuspend = async () => {
    const newStatus = agent.status === "suspended" ? "active" : "suspended";
    const { error } = await supabase.from("agents").update({ status: newStatus } as any).eq("id", agent.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    await logAuditEvent({ action: "agent_suspended", resourceType: "agent", resourceId: agent.id, details: { name: agent.name, newStatus }, previousState: { status: agent.status }, newState: { status: newStatus } });
    toast({ title: newStatus === "suspended" ? "Agent suspended" : "Agent reactivated" });
    onRefresh();
  };

  const handleAutoTrustToggle = async (enabled: boolean) => {
    await supabase.from("agents").update({ auto_trust_enabled: enabled } as any).eq("id", agent.id);
    toast({ title: `Auto trust management ${enabled ? "enabled" : "disabled"}` });
    onRefresh();
  };

  const handleManualOverride = async () => {
    const { error } = await supabase.from("agents").update({ trust_level: overrideLevel, auto_trust_enabled: false } as any).eq("id", agent.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    await logAuditEvent({
      action: "agent_trust_changed", resourceType: "agent", resourceId: agent.id,
      details: { name: agent.name, from: agent.trust_level, to: overrideLevel, reason: overrideReason, manual: true },
      previousState: { trust_level: agent.trust_level },
      newState: { trust_level: overrideLevel },
    });
    toast({ title: `Trust level manually set to ${overrideLevel}` });
    setOverrideOpen(false);
    setOverrideReason("");
    onRefresh();
  };

  const handleRegenKey = async () => {
    const apiKey = crypto.randomUUID();
    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(apiKey));
    const hashHex = Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const { error } = await supabase.from("agents").update({ api_key_hash: hashHex } as any).eq("id", agent.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    await logAuditEvent({ action: "agent_key_regenerated", resourceType: "agent", resourceId: agent.id, details: { name: agent.name } });
    navigator.clipboard.writeText(apiKey);
    toast({ title: "New API key generated and copied to clipboard. Save it now!" });
    onRefresh();
  };

  const handleGenerateDID = async () => {
    setDidLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agent-identity`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session?.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            agent_id: agent.id,
            compliance_certs: [],
            policy_lineage: { lastGovernedBy: "did:nzube:org:default", policyVersion: "v1", governanceMode: "enforce" },
          }),
        }
      );
      const result = await resp.json();
      if (!resp.ok) throw new Error(result.error);
      setDidDoc({ did: result.did, did_document: result.did_document });
      toast({ title: "Sovereign Identity generated", description: result.did });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setDidLoading(false);
    }
  };

  const handleIssueLoanVC = async () => {
    if (!loanSourceEnv || !loanTargetEnv) return;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agent-identity`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session?.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "issue_credential",
            agent_id: agent.id,
            source_environment_id: loanSourceEnv,
            target_environment_id: loanTargetEnv,
            expires_hours: parseInt(loanExpiry) || 24,
          }),
        }
      );
      const result = await resp.json();
      if (!resp.ok) throw new Error(result.error);
      setCredentials((prev) => [...prev, result.credential]);
      setLoanDialogOpen(false);
      toast({ title: "Loan credential issued" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl overflow-auto bg-card border-border">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            {agent.name}
            <TrustBadge level={agent.trust_level} />
            <StatusBadge value={agent.status} />
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-6 mt-6">
          {/* Trust Score Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-foreground">Trust Score</h3>
            <div className="flex items-start gap-6">
              <div className="relative">
                <TrustScoreGauge score={agent.trust_score ?? 50} size={110} />
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <TrustBadge level={agent.trust_level} />
                  {agent.auto_trust_enabled && (
                    <span className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">AUTO</span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>≥80 → Trusted · 40-79 → Standard · &lt;40 → Restricted</p>
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-2 pt-1">
                    <Switch
                      checked={agent.auto_trust_enabled}
                      onCheckedChange={handleAutoTrustToggle}
                    />
                    <Label className="text-xs">Auto Trust Management</Label>
                  </div>
                )}
              </div>
            </div>

            {/* Trust Score History Chart */}
            {historyChartData.length > 1 && (
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historyChartData}>
                    <XAxis dataKey="date" hide />
                    <YAxis domain={[0, 100]} hide />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(224, 71%, 6%)",
                        border: "1px solid hsl(217, 33%, 16%)",
                        borderRadius: 8,
                        color: "hsl(213, 31%, 91%)",
                        fontSize: 12,
                      }}
                    />
                    <Line type="monotone" dataKey="score" stroke="hsl(239, 84%, 67%)" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Trust Factors */}
            {lastEvents.length > 0 && (
              <div className="space-y-1">
                <h4 className="text-xs font-medium text-muted-foreground">Recent Trust Factors</h4>
                <div className="space-y-1 max-h-40 overflow-auto">
                  {lastEvents.map((ev: any, i: number) => (
                    <div key={i} className="flex items-center gap-2 text-xs py-1 px-2 rounded bg-secondary">
                      <span className={`font-mono font-bold ${ev.delta > 0 ? "text-success" : "text-destructive"}`}>
                        {ev.delta > 0 ? "+" : ""}{ev.delta}
                      </span>
                      <span className="text-muted-foreground truncate flex-1">{ev.reason}</span>
                      <span className="text-muted-foreground/60 text-[10px] shrink-0">
                        {formatDistanceToNow(new Date(ev.timestamp), { addSuffix: true })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Manual Override */}
            {isAdmin && !overrideOpen && (
              <Button variant="outline" size="sm" onClick={() => setOverrideOpen(true)} className="text-xs">
                Manual Override
              </Button>
            )}
            {isAdmin && overrideOpen && (
              <div className="space-y-2 p-3 rounded-lg border border-border bg-secondary">
                <Label className="text-xs">Override Trust Level</Label>
                <Select value={overrideLevel} onValueChange={setOverrideLevel}>
                  <SelectTrigger className="h-8 text-xs bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="trusted">Trusted</SelectItem>
                    <SelectItem value="restricted">Restricted</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="Reason for override..."
                  className="text-xs h-8 bg-background"
                />
                <div className="flex gap-2">
                  <Button size="sm" className="text-xs h-7" onClick={handleManualOverride} disabled={!overrideReason}>Apply</Button>
                  <Button size="sm" variant="ghost" className="text-xs h-7" onClick={() => setOverrideOpen(false)}>Cancel</Button>
                </div>
              </div>
            )}
          </div>

          {/* Capital Allocation */}
          <AgentBudgetCard
            agentId={agent.id}
            agentName={agent.name}
            dailyBudgetCents={agent.daily_budget_cents || 0}
            budgetUsedTodayCents={agent.budget_used_today_cents || 0}
            budgetResetAt={agent.budget_reset_at || new Date().toISOString()}
            isAdmin={isAdmin}
            onRefresh={onRefresh}
          />

          {/* Profile */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-foreground">Agent Profile</h3>
            <div className="text-sm text-muted-foreground space-y-1">
              {agent.description && <p>{agent.description}</p>}
              <p>Owner: <span className="text-foreground">{agent.owner || "—"}</span></p>
              <p>Email: <span className="text-foreground">{agent.owner_email || "—"}</span></p>
              <p>Created: <span className="text-foreground">{new Date(agent.created_at).toLocaleDateString()}</span></p>
              {agent.api_key_hash && (
                <p>API Key: <span className="text-foreground font-mono">****{agent.api_key_hash.slice(-4)}</span></p>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {(agent.authorized_resources || []).map((r) => (
                <Badge key={r} variant="outline" className="text-xs">{RESOURCE_LABELS[r] || r}</Badge>
              ))}
            </div>
          </div>

          {/* Sovereign Identity (DID) */}
          {isAdmin && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Fingerprint className="h-4 w-4 text-primary" />
                  Sovereign Identity
                </h3>
                {!didDoc && (
                  <Button size="sm" variant="outline" onClick={handleGenerateDID} disabled={didLoading} className="text-xs gap-1">
                    <Fingerprint className="h-3 w-3" />
                    {didLoading ? "Generating..." : "Generate DID"}
                  </Button>
                )}
              </div>

              {didDoc ? (
                <div className="space-y-2">
                  <div className="p-3 rounded-lg bg-secondary border border-border space-y-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-success" />
                      <code className="text-xs font-mono text-foreground">{didDoc.did}</code>
                    </div>
                    {didDoc.did_document?.["nzube:complianceCerts"]?.length > 0 && (
                      <div className="flex gap-1 flex-wrap">
                        {didDoc.did_document["nzube:complianceCerts"].map((cert: string) => (
                          <Badge key={cert} variant="outline" className="text-xs">{cert}</Badge>
                        ))}
                      </div>
                    )}
                    {didDoc.did_document?.["nzube:policyLineage"] && (
                      <p className="text-xs text-muted-foreground">
                        Governed by: <span className="text-foreground">{didDoc.did_document["nzube:policyLineage"].lastGovernedBy}</span>
                        {" · "}Policy {didDoc.did_document["nzube:policyLineage"].policyVersion}
                      </p>
                    )}
                  </div>

                  {/* Verifiable Credentials */}
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-medium text-muted-foreground">Loan Credentials ({credentials.length})</h4>
                    <Button size="sm" variant="ghost" onClick={() => setLoanDialogOpen(true)} className="text-xs gap-1 h-6">
                      <Send className="h-3 w-3" /> Loan Agent
                    </Button>
                  </div>
                  {credentials.length > 0 && (
                    <div className="space-y-1">
                      {credentials.map((vc: any) => {
                        const srcEnv = environments.find(e => e.id === vc.source_environment_id);
                        const tgtEnv = environments.find(e => e.id === vc.target_environment_id);
                        return (
                          <div key={vc.id} className="flex items-center gap-2 text-xs p-2 rounded bg-secondary">
                            <Badge variant="outline" className="text-[10px]">{vc.credential_type}</Badge>
                            <span className="text-muted-foreground">
                              {srcEnv?.display_name || srcEnv?.name || "?"} → {tgtEnv?.display_name || tgtEnv?.name || "?"}
                            </span>
                            {vc.expires_at && (
                              <span className="text-muted-foreground/60 ml-auto text-[10px]">
                                Expires {formatDistanceToNow(new Date(vc.expires_at), { addSuffix: true })}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No sovereign identity provisioned. Generate a W3C DID document to enable cross-environment agent loans.</p>
              )}

              {/* Loan Dialog */}
              <Dialog open={loanDialogOpen} onOpenChange={setLoanDialogOpen}>
                <DialogContent className="max-w-sm bg-card border-border">
                  <DialogHeader>
                    <DialogTitle className="text-sm">Loan Agent to Environment</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Source Environment</Label>
                      <Select value={loanSourceEnv} onValueChange={setLoanSourceEnv}>
                        <SelectTrigger className="h-8 text-xs bg-secondary"><SelectValue placeholder="Select source..." /></SelectTrigger>
                        <SelectContent>
                          {environments.map(e => (
                            <SelectItem key={e.id} value={e.id}>{e.display_name || e.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Target Environment</Label>
                      <Select value={loanTargetEnv} onValueChange={setLoanTargetEnv}>
                        <SelectTrigger className="h-8 text-xs bg-secondary"><SelectValue placeholder="Select target..." /></SelectTrigger>
                        <SelectContent>
                          {environments.filter(e => e.id !== loanSourceEnv).map(e => (
                            <SelectItem key={e.id} value={e.id}>{e.display_name || e.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Expires In (hours)</Label>
                      <Input value={loanExpiry} onChange={e => setLoanExpiry(e.target.value)} className="h-8 text-xs bg-secondary" type="number" />
                    </div>
                    <p className="text-[10px] text-muted-foreground">A Verifiable Credential will be issued exposing trust score and compliance certs — not training weights or private config.</p>
                    <Button size="sm" onClick={handleIssueLoanVC} disabled={!loanSourceEnv || !loanTargetEnv} className="w-full">Issue Loan Credential</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          )}


          <div className="space-y-3">
            <h3 className="text-sm font-medium text-foreground">Performance</h3>
            <div className="grid grid-cols-2 gap-3">
              <Card className="bg-secondary border-border">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground">Total Requests</p>
                  <p className="text-xl font-bold text-foreground">{agent.total_requests}</p>
                </CardContent>
              </Card>
              <Card className="bg-secondary border-border">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground">Approval Rate</p>
                  <p className="text-xl font-bold text-foreground">{approvalRate}%</p>
                </CardContent>
              </Card>
              <Card className="bg-secondary border-border">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground">Violations</p>
                  <p className="text-xl font-bold text-foreground">{agent.total_violations}</p>
                </CardContent>
              </Card>
              <Card className="bg-secondary border-border">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground">Blocked</p>
                  <p className="text-xl font-bold text-foreground">{agent.total_blocked}</p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-foreground">Recent Activity</h3>
            {recentCRs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent change requests</p>
            ) : (
              <div className="space-y-2 max-h-[250px] overflow-auto">
                {recentCRs.map((cr) => (
                  <div key={cr.id} className="flex items-center justify-between p-2 rounded-lg bg-secondary text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground truncate">{cr.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(cr.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    <div className="flex gap-1 ml-2">
                      <StatusBadge value={cr.status} />
                      <StatusBadge value={cr.risk_level} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Admin Actions */}
          {isAdmin && (
            <div className="space-y-3 border-t border-border pt-4">
              <h3 className="text-sm font-medium text-foreground">Actions</h3>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={agent.status === "suspended" ? "default" : "destructive"}
                  size="sm"
                  onClick={handleSuspend}
                  className="gap-1"
                >
                  <Ban className="h-3 w-3" />
                  {agent.status === "suspended" ? "Reactivate" : "Suspend Agent"}
                </Button>
                <Button variant="outline" size="sm" onClick={handleRegenKey} className="gap-1">
                  <RefreshCw className="h-3 w-3" /> Regenerate Key
                </Button>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─── Main Page ──────────────────────────────────────────────────
export default function Agents() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterTrust, setFilterTrust] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "trust_score">("name");
  const [registerOpen, setRegisterOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const { isAdmin } = useAuth();

  const fetchAgents = async () => {
    const { data } = await supabase.from("agents").select("*").order("created_at", { ascending: false });
    setAgents((data as Agent[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchAgents(); }, []);

  const filtered = useMemo(() => {
    let result = agents.filter((a) => {
      const matchSearch = !search || a.name.toLowerCase().includes(search.toLowerCase()) || (a.owner || "").toLowerCase().includes(search.toLowerCase());
      const matchTrust = filterTrust === "all" || a.trust_level === filterTrust;
      const matchStatus = filterStatus === "all" || a.status === filterStatus;
      return matchSearch && matchTrust && matchStatus;
    });
    if (sortBy === "trust_score") {
      result = [...result].sort((a, b) => (b.trust_score ?? 50) - (a.trust_score ?? 50));
    }
    return result;
  }, [agents, search, filterTrust, filterStatus, sortBy]);

  const { search: tableSearch, setSearch: setTableSearch, page, setPage, totalPages, totalFiltered, paged } = useTableControls({
    data: filtered,
    searchFields: ["name", "owner"] as (keyof Agent)[],
    pageSize: 15,
  });

  const totalAgents = agents.length;
  const activeAgents = agents.filter((a) => a.status === "active").length;
  const totalReqs = agents.reduce((s, a) => s + a.total_requests, 0);
  const totalApproved = agents.reduce((s, a) => s + a.total_approved, 0);
  const avgApproval = totalReqs > 0 ? Math.round((totalApproved / totalReqs) * 100) : 0;
  const attentionCount = agents.filter((a) => (a.trust_score ?? 50) < 40 || a.total_violations > 5).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Agent Registry</h1>
          <p className="text-sm text-muted-foreground">Manage AI agents and their access permissions</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => exportToCSV(agents.map(a => ({ name: a.name, owner: a.owner, trust_score: a.trust_score, trust_level: a.trust_level, status: a.status, total_requests: a.total_requests, total_approved: a.total_approved, total_violations: a.total_violations })), "agents")}>
            <Download className="h-4 w-4" /> Export
          </Button>
          {isAdmin && (
            <Button className="gap-2" onClick={() => setRegisterOpen(true)}>
              <Plus className="h-4 w-4" /> Register Agent
            </Button>
          )}
        </div>
      </div>

      <ContextualTip tipId="agent_trust" message="Tip: New agents start with a trust score of 50. It adjusts automatically based on behavior — approved actions increase it, violations decrease it." />

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10"><Users className="h-5 w-5 text-primary" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Total Agents</p>
              <p className="text-2xl font-bold text-foreground">{totalAgents}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-success/10"><Activity className="h-5 w-5 text-success" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Active Agents</p>
              <p className="text-2xl font-bold text-foreground">{activeAgents}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10"><TrendingUp className="h-5 w-5 text-primary" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Avg Approval Rate</p>
              <p className="text-2xl font-bold text-foreground">{avgApproval}%</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-destructive/10"><ShieldAlert className="h-5 w-5 text-destructive" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Needs Attention</p>
              <p className="text-2xl font-bold text-foreground">{attentionCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by name or owner..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 bg-secondary" />
        </div>
        <Select value={filterTrust} onValueChange={setFilterTrust}>
          <SelectTrigger className="w-36 bg-secondary"><SelectValue placeholder="Trust Level" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Trust</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="trusted">Trusted</SelectItem>
            <SelectItem value="restricted">Restricted</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36 bg-secondary"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
          <SelectTrigger className="w-36 bg-secondary"><SelectValue placeholder="Sort By" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="name">Sort: Name</SelectItem>
            <SelectItem value="trust_score">Sort: Trust Score</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <TablePagination
        search={tableSearch}
        onSearchChange={setTableSearch}
        searchPlaceholder="Search agents..."
        page={page}
        totalPages={totalPages}
        totalFiltered={totalFiltered}
        totalItems={filtered.length}
        onPageChange={setPage}
      />

      {/* Table */}
      <Card className="bg-card border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border">
              <TableHead>Name</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Trust Score</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Resources</TableHead>
              <TableHead>Last Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i} className="border-border">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No agents found</TableCell></TableRow>
            ) : (
              paged.map((a) => {
                const trend = getTrend(a.trust_score_history);
                const resources = a.authorized_resources || [];
                return (
                  <TableRow
                    key={a.id}
                    className="border-border cursor-pointer hover:bg-accent/50"
                    onClick={() => { setSelectedAgent(a); setDetailOpen(true); }}
                  >
                    <TableCell className="font-medium text-foreground">{a.name}</TableCell>
                    <TableCell className="text-muted-foreground">{a.owner || "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <TrustScoreBar score={a.trust_score ?? 50} />
                        {trend === "up" && <ArrowUp className="h-3 w-3 text-success" />}
                        {trend === "down" && <ArrowDown className="h-3 w-3 text-destructive" />}
                      </div>
                    </TableCell>
                    <TableCell><StatusBadge value={a.status} /></TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {resources.slice(0, 3).map((r) => (
                          <Badge key={r} variant="outline" className="text-xs">{RESOURCE_LABELS[r] || r}</Badge>
                        ))}
                        {resources.length > 3 && (
                          <Badge variant="outline" className="text-xs">+{resources.length - 3} more</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {a.last_active_at ? formatDistanceToNow(new Date(a.last_active_at), { addSuffix: true }) : "Never"}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      <RegisterAgentModal open={registerOpen} onOpenChange={setRegisterOpen} onSaved={fetchAgents} isAdmin={isAdmin} />
      <AgentDetailPanel
        agent={selectedAgent}
        open={detailOpen}
        onOpenChange={(o) => { setDetailOpen(o); if (!o) setTimeout(fetchAgents, 200); }}
        isAdmin={isAdmin}
        onRefresh={fetchAgents}
      />
    </div>
  );
}
