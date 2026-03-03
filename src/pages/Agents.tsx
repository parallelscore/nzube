import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/audit";
import { useAuth } from "@/hooks/useAuth";
import { useEnvironment } from "@/hooks/useEnvironment";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/hooks/use-toast";
import {
  Bot, Search, Plus, Users, Activity, ShieldAlert, TrendingUp,
  Copy, AlertTriangle, CheckCircle, Ban, RefreshCw, ChevronDown,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const RESOURCE_TYPES = [
  "ec2_instance", "s3_bucket", "rds_instance", "security_group",
  "iam_role", "vpc", "lambda_function", "ecs_service", "load_balancer",
];

const RESOURCE_LABELS: Record<string, string> = {
  ec2_instance: "EC2 Instance",
  s3_bucket: "S3 Bucket",
  rds_instance: "RDS Instance",
  security_group: "Security Group",
  iam_role: "IAM Role",
  vpc: "VPC",
  lambda_function: "Lambda Function",
  ecs_service: "ECS Service",
  load_balancer: "Load Balancer",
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

function ApprovalBar({ rate }: { rate: number }) {
  const color = rate >= 80 ? "bg-success" : rate >= 50 ? "bg-warning" : "bg-destructive";
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-foreground font-medium w-10">{rate}%</span>
      <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden max-w-[60px]">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${rate}%` }} />
      </div>
    </div>
  );
}

// ─── Register Agent Modal ───────────────────────────────────────
function RegisterAgentModal({
  open,
  onOpenChange,
  onSaved,
  isAdmin,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
  isAdmin: boolean;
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
    if (!name) return;
    setSaving(true);
    const apiKey = crypto.randomUUID();
    // Simple hash (for demo — in production use server-side bcrypt)
    const encoder = new TextEncoder();
    const data = encoder.encode(apiKey);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

    const { error } = await supabase.from("agents").insert({
      name,
      description,
      owner,
      owner_email: ownerEmail,
      authorized_resources: resources,
      authorized_environments: authorizedEnvs,
      trust_level: trustLevel,
      api_key_hash: hashHex,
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
              <Button variant="outline" size="icon" onClick={copyKey}>
                <Copy className="h-4 w-4" />
              </Button>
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
        <DialogHeader>
          <DialogTitle>Register Agent</DialogTitle>
        </DialogHeader>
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
  agent,
  open,
  onOpenChange,
  isAdmin,
  onRefresh,
}: {
  agent: Agent | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  isAdmin: boolean;
  onRefresh: () => void;
}) {
  const [recentCRs, setRecentCRs] = useState<any[]>([]);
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
    }
  }, [agent, open]);

  if (!agent) return null;

  const approvalRate = agent.total_requests > 0
    ? Math.round((agent.total_approved / agent.total_requests) * 100)
    : 0;

  const handleSuspend = async () => {
    const newStatus = agent.status === "suspended" ? "active" : "suspended";
    const { error } = await supabase.from("agents").update({ status: newStatus } as any).eq("id", agent.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    await logAuditEvent({ action: "agent_suspended", resourceType: "agent", resourceId: agent.id, details: { name: agent.name, newStatus }, previousState: { status: agent.status }, newState: { status: newStatus } });
    toast({ title: newStatus === "suspended" ? "Agent suspended" : "Agent reactivated" });
    onRefresh();
  };

  const handleTrustChange = async (level: string) => {
    const { error } = await supabase.from("agents").update({ trust_level: level } as any).eq("id", agent.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    await logAuditEvent({ action: "agent_trust_changed", resourceType: "agent", resourceId: agent.id, details: { name: agent.name, from: agent.trust_level, to: level }, previousState: { trust_level: agent.trust_level }, newState: { trust_level: level } });
    toast({ title: `Trust level set to ${level}` });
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-auto bg-card border-border">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            {agent.name}
            <TrustBadge level={agent.trust_level} />
            <StatusBadge value={agent.status} />
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-6 mt-6">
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

          {/* Performance */}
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
                  <p className="text-xs text-muted-foreground">Trust Level</p>
                  <TrustBadge level={agent.trust_level} />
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
                <Select onValueChange={handleTrustChange} value={agent.trust_level}>
                  <SelectTrigger className="w-auto h-9 bg-secondary text-sm gap-1">
                    <span>Trust: </span><SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="trusted">Trusted</SelectItem>
                    <SelectItem value="restricted">Restricted</SelectItem>
                  </SelectContent>
                </Select>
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
    return agents.filter((a) => {
      const matchSearch = !search || a.name.toLowerCase().includes(search.toLowerCase()) || (a.owner || "").toLowerCase().includes(search.toLowerCase());
      const matchTrust = filterTrust === "all" || a.trust_level === filterTrust;
      const matchStatus = filterStatus === "all" || a.status === filterStatus;
      return matchSearch && matchTrust && matchStatus;
    });
  }, [agents, search, filterTrust, filterStatus]);

  const totalAgents = agents.length;
  const activeAgents = agents.filter((a) => a.status === "active").length;
  const totalReqs = agents.reduce((s, a) => s + a.total_requests, 0);
  const totalApproved = agents.reduce((s, a) => s + a.total_approved, 0);
  const avgApproval = totalReqs > 0 ? Math.round((totalApproved / totalReqs) * 100) : 0;
  const attentionCount = agents.filter((a) => a.trust_level === "restricted" || a.total_violations > 5).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Agent Registry</h1>
          <p className="text-sm text-muted-foreground">Manage AI agents and their access permissions</p>
        </div>
        {isAdmin && (
          <Button className="gap-2" onClick={() => setRegisterOpen(true)}>
            <Plus className="h-4 w-4" /> Register Agent
          </Button>
        )}
      </div>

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
      </div>

      {/* Table */}
      <Card className="bg-card border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border">
              <TableHead>Name</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Trust Level</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Resources</TableHead>
              <TableHead>Approval Rate</TableHead>
              <TableHead>Last Active</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No agents found</TableCell></TableRow>
            ) : (
              filtered.map((a) => {
                const rate = a.total_requests > 0 ? Math.round((a.total_approved / a.total_requests) * 100) : 0;
                const resources = a.authorized_resources || [];
                return (
                  <TableRow
                    key={a.id}
                    className="border-border cursor-pointer hover:bg-accent/50"
                    onClick={() => { setSelectedAgent(a); setDetailOpen(true); }}
                  >
                    <TableCell className="font-medium text-foreground">{a.name}</TableCell>
                    <TableCell className="text-muted-foreground">{a.owner || "—"}</TableCell>
                    <TableCell><TrustBadge level={a.trust_level} /></TableCell>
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
                    <TableCell><ApprovalBar rate={rate} /></TableCell>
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
