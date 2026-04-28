import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, AlertTriangle, Building2, CheckCircle2, Clock3, Eye, Flag, GitBranch, RadioTower, ShieldAlert, ToggleRight, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

type AdminMode = "customers" | "analytics" | "audit" | "controls";

type Organization = {
  id: string;
  name: string;
  slug: string;
  lifecycle_status: string;
  current_plan: string;
  human_seats_used: number;
  human_seats_limit: number;
  agent_seats_used: number;
  agent_seats_limit: number;
  health_score: number;
  evaluation_latency_p95_ms: number;
  owner_name: string | null;
  owner_email: string | null;
  last_active_at: string | null;
};

type ActionLog = {
  id: string;
  organization_id: string | null;
  intent: string;
  policy_result: string;
  policies_triggered: string[];
  culture_corrected: boolean;
  culture_blocked: boolean;
  escalation_status: string;
  evaluation_latency_ms: number;
  created_at: string;
};

type TenantIntegration = {
  id: string;
  organization_id: string;
  provider: string;
  status: string;
  active: boolean;
  error_rate: number;
  last_intent_at: string | null;
};

type Certification = {
  id: string;
  organization_id: string | null;
  agent_name: string;
  skill_name: string;
  status: string;
  certified_at: string;
  expires_at: string | null;
};

type SclSnippet = {
  id: string;
  organization_id: string;
  title: string;
  snippet: string;
  layer: string;
  active: boolean;
};

type PolicyNode = {
  id: string;
  organization_id: string | null;
  rule_name: string;
  rule_type: string;
  source_scope: string;
  target_scope: string;
  inheritance_mode: string;
  active: boolean;
};

type BetaFeature = {
  id: string;
  feature_key: string;
  name: string;
  description: string | null;
  globally_enabled: boolean;
  risk_level: string;
};

const fallbackOrganizations: Organization[] = [
  { id: "northstar", name: "Northstar Health", slug: "northstar-health", lifecycle_status: "active", current_plan: "Mission Control", human_seats_used: 86, human_seats_limit: 120, agent_seats_used: 41, agent_seats_limit: 60, health_score: 94, evaluation_latency_p95_ms: 1320, owner_name: "Avery Stone", owner_email: "avery@northstar.example", last_active_at: new Date().toISOString() },
  { id: "atlas", name: "Atlas Bank", slug: "atlas-bank", lifecycle_status: "at-risk", current_plan: "Private Beta", human_seats_used: 34, human_seats_limit: 50, agent_seats_used: 19, agent_seats_limit: 25, health_score: 68, evaluation_latency_p95_ms: 2240, owner_name: "Mina Patel", owner_email: "mina@atlas.example", last_active_at: new Date(Date.now() - 86400000).toISOString() },
  { id: "civic", name: "Civic Grid", slug: "civic-grid", lifecycle_status: "onboarding", current_plan: "Design Partner", human_seats_used: 18, human_seats_limit: 40, agent_seats_used: 7, agent_seats_limit: 20, health_score: 82, evaluation_latency_p95_ms: 980, owner_name: "Theo Marsh", owner_email: "theo@civic.example", last_active_at: new Date(Date.now() - 3600000).toISOString() },
];

const fallbackLogs: ActionLog[] = [
  { id: "1", organization_id: "northstar", intent: "Provision production inference endpoint", policy_result: "auto_approved", policies_triggered: ["Budget Velocity Guardrail"], culture_corrected: false, culture_blocked: false, escalation_status: "auto_approved", evaluation_latency_ms: 1180, created_at: new Date().toISOString() },
  { id: "2", organization_id: "atlas", intent: "Expand data retention window", policy_result: "escalated", policies_triggered: ["PII Retention", "SOX Change Approval"], culture_corrected: true, culture_blocked: false, escalation_status: "human_escalated", evaluation_latency_ms: 2140, created_at: new Date(Date.now() - 1800000).toISOString() },
  { id: "3", organization_id: "atlas", intent: "Bypass locked Terraform module", policy_result: "blocked", policies_triggered: ["Paved Road Enforcement"], culture_corrected: false, culture_blocked: true, escalation_status: "blocked", evaluation_latency_ms: 1640, created_at: new Date(Date.now() - 7200000).toISOString() },
  { id: "4", organization_id: "civic", intent: "Update campaign support agent tone", policy_result: "auto_approved", policies_triggered: ["Brand DNA"], culture_corrected: true, culture_blocked: false, escalation_status: "auto_approved", evaluation_latency_ms: 860, created_at: new Date(Date.now() - 10800000).toISOString() },
];

const fallbackIntegrations: TenantIntegration[] = [
  { id: "i1", organization_id: "northstar", provider: "Terraform Cloud", status: "healthy", active: true, error_rate: 0.4, last_intent_at: new Date().toISOString() },
  { id: "i2", organization_id: "atlas", provider: "GitHub Actions", status: "degraded", active: true, error_rate: 3.8, last_intent_at: new Date(Date.now() - 4500000).toISOString() },
  { id: "i3", organization_id: "civic", provider: "Slack", status: "healthy", active: true, error_rate: 0.1, last_intent_at: new Date(Date.now() - 900000).toISOString() },
];

const fallbackCertifications: Certification[] = [
  { id: "c1", organization_id: "northstar", agent_name: "InfraPilot-7", skill_name: "Kubernetes Cost Guardrails", status: "verified", certified_at: new Date().toISOString(), expires_at: null },
  { id: "c2", organization_id: "atlas", agent_name: "LedgerOps", skill_name: "SOX Evidence Packaging", status: "expiring", certified_at: new Date().toISOString(), expires_at: new Date(Date.now() + 604800000).toISOString() },
  { id: "c3", organization_id: "civic", agent_name: "CommsDraft", skill_name: "Public Sector Tone", status: "verified", certified_at: new Date().toISOString(), expires_at: null },
];

const fallbackSnippets: SclSnippet[] = [
  { id: "s1", organization_id: "northstar", title: "Clinical Safety Tone", layer: "culture", active: true, snippet: "Agents must explain risk in calm operational language and escalate ambiguous patient-impacting changes." },
  { id: "s2", organization_id: "atlas", title: "Financial Control Boundary", layer: "compliance", active: true, snippet: "Any retention, export, or privilege expansion touching regulated records requires human sign-off." },
];

const fallbackPolicyTree: PolicyNode[] = [
  { id: "p1", organization_id: "northstar", rule_name: "Global Safety Baseline", rule_type: "safety", source_scope: "global", target_scope: "production", inheritance_mode: "tighten_only", active: true },
  { id: "p2", organization_id: "atlas", rule_name: "Financial Evidence Chain", rule_type: "compliance", source_scope: "global", target_scope: "finance", inheritance_mode: "locked", active: true },
  { id: "p3", organization_id: "civic", rule_name: "Public Tone Playbook", rule_type: "culture", source_scope: "global", target_scope: "communications", inheritance_mode: "local_override", active: true },
];

const fallbackFeatures: BetaFeature[] = [
  { id: "b1", feature_key: "shadow_digest_v2", name: "Shadow Digest v2", description: "Expanded would-have-blocked executive summaries.", globally_enabled: true, risk_level: "low" },
  { id: "b2", feature_key: "culture_score", name: "Culture Alignment Score", description: "Aggregate culture-layer correction scoring.", globally_enabled: false, risk_level: "medium" },
  { id: "b3", feature_key: "support_impersonation", name: "Read-only Support Mode", description: "View tenant Policy Mesh for troubleshooting.", globally_enabled: false, risk_level: "high" },
];

function statusClass(status: string) {
  if (["active", "healthy", "verified", "auto_approved"].includes(status)) return "border-success/40 bg-success/10 text-success";
  if (["at-risk", "degraded", "expiring", "human_escalated", "escalated"].includes(status)) return "border-warning/40 bg-warning/10 text-warning";
  if (["blocked", "down", "revoked"].includes(status)) return "border-destructive/40 bg-destructive/10 text-destructive";
  return "border-info/40 bg-info/10 text-info";
}

function getLocalDateBoundary(dateValue: string, boundary: "start" | "end") {
  const [year, month, day] = dateValue.split("-").map(Number);
  if (!year || !month || !day) return boundary === "start" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  const localDate = boundary === "start" ? new Date(year, month - 1, day, 0, 0, 0, 0) : new Date(year, month - 1, day, 23, 59, 59, 999);
  return localDate.getTime();
}

function inDateRange(value: string | null, startDate: string, endDate: string) {
  if (!startDate && !endDate) return true;
  if (!value) return false;
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return false;
  const start = startDate ? getLocalDateBoundary(startDate, "start") : Number.NEGATIVE_INFINITY;
  const end = endDate ? getLocalDateBoundary(endDate, "end") : Number.POSITIVE_INFINITY;
  return time >= start && time <= end;
}

function getAdminTimeZoneLabel() {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const offset = new Intl.DateTimeFormat(undefined, { timeZoneName: "shortOffset" })
    .formatToParts(new Date())
    .find((part) => part.type === "timeZoneName")?.value;
  return [timeZone, offset].filter(Boolean).join(" · ");
}

function StatCard({ title, value, detail, icon: Icon, tone = "info" }: { title: string; value: string; detail: string; icon: typeof Activity; tone?: "success" | "warning" | "destructive" | "info" }) {
  return (
    <Card className="border-border/80 bg-card/80 shadow-none">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">{title}</CardTitle>
        <Icon className={cn("h-4 w-4", tone === "success" && "text-success", tone === "warning" && "text-warning", tone === "destructive" && "text-destructive", tone === "info" && "text-info")} />
      </CardHeader>
      <CardContent>
        <div className="font-mono text-2xl font-semibold text-foreground">{value}</div>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

function DashboardFilters({ organizations, filterOrgId, setFilterOrgId, startDate, setStartDate, endDate, setEndDate }: { organizations: Organization[]; filterOrgId: string; setFilterOrgId: (value: string) => void; startDate: string; setStartDate: (value: string) => void; endDate: string; setEndDate: (value: string) => void }) {
  const timeZoneLabel = getAdminTimeZoneLabel();

  return (
    <Card className="border-border bg-card shadow-none">
      <CardContent className="grid gap-3 p-4 md:grid-cols-[1.4fr_1fr_1fr_auto] md:items-end">
        <label className="space-y-2 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Organization
          <select value={filterOrgId} onChange={(event) => setFilterOrgId(event.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            <option value="all">All organizations</option>
            {organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
          </select>
        </label>
        <label className="space-y-2 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Start date
          <Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
        </label>
        <label className="space-y-2 text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
          End date
          <Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
        </label>
        <Button variant="outline" onClick={() => { setFilterOrgId("all"); setStartDate(""); setEndDate(""); }}>Reset</Button>
        <div className="text-xs text-muted-foreground md:col-span-4">Date filters use full local admin days in {timeZoneLabel}.</div>
      </CardContent>
    </Card>
  );
}

async function loadTable<T>(table: string, fallback: T[]): Promise<T[]> {
  const { data, error } = await (supabase as any).from(table).select("*");
  if (error || !data?.length) return fallback;
  return data as T[];
}

export default function InternalAdmin({ mode }: { mode: AdminMode }) {
  const [organizations, setOrganizations] = useState<Organization[]>(fallbackOrganizations);
  const [logs, setLogs] = useState<ActionLog[]>(fallbackLogs);
  const [integrations, setIntegrations] = useState<TenantIntegration[]>(fallbackIntegrations);
  const [certifications, setCertifications] = useState<Certification[]>(fallbackCertifications);
  const [snippets, setSnippets] = useState<SclSnippet[]>(fallbackSnippets);
  const [policyTree, setPolicyTree] = useState<PolicyNode[]>(fallbackPolicyTree);
  const [features, setFeatures] = useState<BetaFeature[]>(fallbackFeatures);
  const [selectedOrgId, setSelectedOrgId] = useState(fallbackOrganizations[0].id);
  const [filterOrgId, setFilterOrgId] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    Promise.all([
      loadTable<Organization>("organizations", fallbackOrganizations),
      loadTable<ActionLog>("action_logs", fallbackLogs),
      loadTable<TenantIntegration>("tenant_integrations", fallbackIntegrations),
      loadTable<Certification>("agent_certifications", fallbackCertifications),
      loadTable<SclSnippet>("tenant_scl_snippets", fallbackSnippets),
      loadTable<PolicyNode>("policy_inheritance_tree", fallbackPolicyTree),
      loadTable<BetaFeature>("beta_features", fallbackFeatures),
    ]).then(([orgs, actionRows, integrationRows, certRows, snippetRows, treeRows, featureRows]) => {
      setOrganizations(orgs);
      setLogs(actionRows);
      setIntegrations(integrationRows);
      setCertifications(certRows);
      setSnippets(snippetRows);
      setPolicyTree(treeRows);
      setFeatures(featureRows);
      if (orgs[0]) setSelectedOrgId(orgs[0].id);
    });
  }, []);

  const filteredOrganizations = useMemo(
    () => organizations.filter((org) => (filterOrgId === "all" || org.id === filterOrgId) && inDateRange(org.last_active_at, startDate, endDate)),
    [organizations, filterOrgId, startDate, endDate]
  );

  const filteredLogs = useMemo(
    () => logs.filter((log) => (filterOrgId === "all" || log.organization_id === filterOrgId) && inDateRange(log.created_at, startDate, endDate)),
    [logs, filterOrgId, startDate, endDate]
  );

  const selectedOrg = filteredOrganizations.find((org) => org.id === selectedOrgId) ?? filteredOrganizations[0] ?? organizations[0];
  const orgName = (id: string | null) => organizations.find((org) => org.id === id)?.name ?? "Global";

  const metrics = useMemo(() => {
    const auto = filteredLogs.filter((log) => log.escalation_status === "auto_approved").length;
    const escalated = filteredLogs.filter((log) => log.escalation_status === "human_escalated" || log.policy_result === "escalated").length;
    const blocked = filteredLogs.filter((log) => log.policy_result === "blocked" || log.escalation_status === "blocked").length;
    const cultureTouched = filteredLogs.filter((log) => log.culture_corrected || log.culture_blocked).length;
    const latency = Math.round(filteredLogs.reduce((sum, log) => sum + log.evaluation_latency_ms, 0) / Math.max(filteredLogs.length, 1));
    return { auto, escalated, blocked, cultureTouched, latency };
  }, [filteredLogs]);

  const interventionData = [
    { name: "Auto-approved", value: metrics.auto },
    { name: "Human-escalated", value: metrics.escalated },
    { name: "Blocked", value: metrics.blocked },
  ];

  const latencyData = filteredLogs.slice(0, 12).reverse().map((log, index) => ({ name: `T-${filteredLogs.length - index}`, latency: log.evaluation_latency_ms, target: 2000 }));

  const violationData = Object.entries(
    filteredLogs.flatMap((log) => log.policies_triggered ?? []).reduce<Record<string, number>>((acc, policy) => {
      acc[policy] = (acc[policy] ?? 0) + 1;
      return acc;
    }, {})
  ).map(([name, count]) => ({ name, count }));

  const templateData = [
    { name: "Safety Baseline", adoption: 31 },
    { name: "Brand DNA", adoption: 24 },
    { name: "SOX Evidence", adoption: 17 },
    { name: "Cost Guardrails", adoption: 14 },
  ];

  return (
    <div className="min-h-full space-y-6 bg-background text-foreground">
      <div className="flex flex-col gap-3 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-muted-foreground">
            <RadioTower className="h-4 w-4 text-success" /> Nzube internal operations
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Governance Command Center</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Tenant lifecycle, policy accountability, feature adoption, and system health for high-stakes client governance.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
          <div className="border border-border bg-card px-3 py-2"><span className="block text-success">LIVE</span><span className="text-muted-foreground">Signal</span></div>
          <div className="border border-border bg-card px-3 py-2"><span className="block text-warning">&lt;2s</span><span className="text-muted-foreground">Target</span></div>
          <div className="border border-border bg-card px-3 py-2"><span className="block text-info">ADMIN</span><span className="text-muted-foreground">Scope</span></div>
        </div>
      </div>

      {mode === "customers" && (
        <div className="space-y-6">
          <DashboardFilters organizations={organizations} filterOrgId={filterOrgId} setFilterOrgId={setFilterOrgId} startDate={startDate} setStartDate={setStartDate} endDate={endDate} setEndDate={setEndDate} />

          <div className="grid gap-3 md:grid-cols-4">
            <StatCard title="Private beta tenants" value={`${filteredOrganizations.length}`} detail="Organizations under active governance" icon={Building2} tone="info" />
            <StatCard title="At-risk" value={`${filteredOrganizations.filter((org) => org.lifecycle_status === "at-risk").length}`} detail="Needs success intervention" icon={AlertTriangle} tone="warning" />
            <StatCard title="Agent seats" value={`${filteredOrganizations.reduce((sum, org) => sum + org.agent_seats_used, 0)}`} detail="Governed AI workers" icon={Users} tone="success" />
            <StatCard title="P95 latency" value={`${Math.round(filteredOrganizations.reduce((sum, org) => sum + org.evaluation_latency_p95_ms, 0) / Math.max(filteredOrganizations.length, 1))}ms`} detail="Across active tenants" icon={Clock3} tone="success" />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
            <Card className="border-border bg-card shadow-none">
              <CardHeader><CardTitle>Customer lifecycle overview</CardTitle></CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Organization</TableHead><TableHead>Status</TableHead><TableHead>Plan</TableHead><TableHead>Human seats</TableHead><TableHead>Agent seats</TableHead><TableHead>Health</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOrganizations.map((org) => (
                      <TableRow key={org.id} className="cursor-pointer" onClick={() => setSelectedOrgId(org.id)}>
                        <TableCell><div className="font-medium">{org.name}</div><div className="text-xs text-muted-foreground">{org.owner_email}</div></TableCell>
                        <TableCell><Badge variant="outline" className={statusClass(org.lifecycle_status)}>{org.lifecycle_status}</Badge></TableCell>
                        <TableCell>{org.current_plan}</TableCell>
                        <TableCell className="font-mono">{org.human_seats_used}/{org.human_seats_limit}</TableCell>
                        <TableCell className="font-mono">{org.agent_seats_used}/{org.agent_seats_limit}</TableCell>
                        <TableCell><div className="flex items-center gap-2"><Progress value={org.health_score} className="h-2 w-20" /><span className="font-mono text-xs">{org.health_score}</span></div></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-none">
              <CardHeader><CardTitle>Tenant detail: {selectedOrg?.name}</CardTitle></CardHeader>
              <CardContent>
                <Tabs defaultValue="mesh">
                  <TabsList className="grid w-full grid-cols-3"><TabsTrigger value="mesh">Mesh</TabsTrigger><TabsTrigger value="scl">SCL</TabsTrigger><TabsTrigger value="skills">Skills</TabsTrigger></TabsList>
                  <TabsContent value="mesh" className="mt-4 space-y-3">
                    {policyTree.filter((node) => !node.organization_id || node.organization_id === selectedOrg?.id).map((node) => (
                      <div key={node.id} className="border border-border bg-background p-3">
                        <div className="flex items-center justify-between gap-2"><span className="font-medium">{node.rule_name}</span><Badge variant="outline" className={statusClass(node.rule_type)}>{node.rule_type}</Badge></div>
                        <div className="mt-2 font-mono text-xs text-muted-foreground">{node.source_scope} → {node.target_scope} · {node.inheritance_mode}</div>
                      </div>
                    ))}
                  </TabsContent>
                  <TabsContent value="scl" className="mt-4 space-y-3">
                    {snippets.filter((snippet) => snippet.organization_id === selectedOrg?.id).map((snippet) => (
                      <div key={snippet.id} className="border border-border bg-background p-3"><div className="font-medium">{snippet.title}</div><p className="mt-2 text-sm text-muted-foreground">{snippet.snippet}</p></div>
                    ))}
                  </TabsContent>
                  <TabsContent value="skills" className="mt-4 space-y-3">
                    {certifications.filter((cert) => cert.organization_id === selectedOrg?.id).map((cert) => (
                      <div key={cert.id} className="flex items-center justify-between border border-border bg-background p-3"><div><div className="font-medium">{cert.agent_name}</div><div className="text-xs text-muted-foreground">{cert.skill_name}</div></div><Badge variant="outline" className={statusClass(cert.status)}>{cert.status}</Badge></div>
                    ))}
                  </TabsContent>
                </Tabs>
                <Button variant="outline" className="mt-4 w-full gap-2"><Eye className="h-4 w-4" /> Open read-only support mode</Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {mode === "analytics" && (
        <div className="space-y-6">
          <DashboardFilters organizations={organizations} filterOrgId={filterOrgId} setFilterOrgId={setFilterOrgId} startDate={startDate} setStartDate={setStartDate} endDate={endDate} setEndDate={setEndDate} />

          <div className="grid gap-3 md:grid-cols-4">
            <StatCard title="Intervention rate" value={`${Math.round(((metrics.escalated + metrics.blocked) / Math.max(filteredLogs.length, 1)) * 100)}%`} detail="Escalated or blocked actions" icon={ShieldAlert} tone="warning" />
            <StatCard title="Culture alignment" value={`${Math.round((metrics.cultureTouched / Math.max(filteredLogs.length, 1)) * 100)}%`} detail="Corrected or blocked by culture layer" icon={GitBranch} tone="info" />
            <StatCard title="Avg latency" value={`${metrics.latency}ms`} detail="Governance evaluation time" icon={Clock3} tone={metrics.latency < 2000 ? "success" : "warning"} />
            <StatCard title="Policy triggers" value={`${violationData.reduce((sum, item) => sum + item.count, 0)}`} detail="Global safety rule hits" icon={AlertTriangle} tone="destructive" />
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="border-border bg-card shadow-none"><CardHeader><CardTitle>Auto-approved vs escalated</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={interventionData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={105}>{interventionData.map((_, index) => <Cell key={index} fill={`hsl(var(${index === 0 ? "--success" : index === 1 ? "--warning" : "--destructive"}))`} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></CardContent></Card>
            <Card className="border-border bg-card shadow-none"><CardHeader><CardTitle>Latency monitor</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><AreaChart data={latencyData}><CartesianGrid stroke="hsl(var(--border))" /><XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" /><YAxis stroke="hsl(var(--muted-foreground))" /><Tooltip /><Area type="monotone" dataKey="latency" stroke="hsl(var(--info))" fill="hsl(var(--info) / 0.16)" /><Area type="monotone" dataKey="target" stroke="hsl(var(--success))" fill="transparent" /></AreaChart></ResponsiveContainer></CardContent></Card>
            <Card className="border-border bg-card shadow-none xl:col-span-2"><CardHeader><CardTitle>Policy violation trends</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{violationData.map((item) => <div key={item.name} className="border border-border bg-background p-4"><div className="text-sm font-medium">{item.name}</div><div className="mt-4 h-2 bg-muted"><div className="h-2 bg-destructive" style={{ width: `${Math.min(item.count * 30, 100)}%` }} /></div><div className="mt-2 font-mono text-xs text-muted-foreground">{item.count} triggers</div></div>)}</CardContent></Card>
          </div>
        </div>
      )}

      {mode === "audit" && (
        <div className="grid gap-6 xl:grid-cols-[1fr_0.8fr]">
          <Card className="border-border bg-card shadow-none"><CardHeader><CardTitle>Tamper-evident action logs</CardTitle></CardHeader><CardContent className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Tenant</TableHead><TableHead>Intent</TableHead><TableHead>Result</TableHead><TableHead>Latency</TableHead><TableHead>Trace</TableHead></TableRow></TableHeader><TableBody>{logs.map((log) => <TableRow key={log.id}><TableCell>{orgName(log.organization_id)}</TableCell><TableCell className="max-w-sm truncate">{log.intent}</TableCell><TableCell><Badge variant="outline" className={statusClass(log.policy_result)}>{log.policy_result}</Badge></TableCell><TableCell className="font-mono">{log.evaluation_latency_ms}ms</TableCell><TableCell className="font-mono text-xs text-muted-foreground">{log.id.slice(0, 8)}</TableCell></TableRow>)}</TableBody></Table></CardContent></Card>
          <Card className="border-border bg-card shadow-none"><CardHeader><CardTitle>Audit trace depth</CardTitle></CardHeader><CardContent className="space-y-4"><ResponsiveContainer width="100%" height={220}><BarChart data={templateData}><CartesianGrid stroke="hsl(var(--border))" /><XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" /><YAxis stroke="hsl(var(--muted-foreground))" /><Tooltip /><Bar dataKey="adoption" fill="hsl(var(--primary))" /></BarChart></ResponsiveContainer><div className="space-y-2">{integrations.map((item) => <div key={item.id} className="flex items-center justify-between border border-border bg-background p-3"><div><div className="font-medium">{item.provider}</div><div className="text-xs text-muted-foreground">{orgName(item.organization_id)} · {item.error_rate}% errors</div></div><Badge variant="outline" className={statusClass(item.status)}>{item.status}</Badge></div>)}</div></CardContent></Card>
        </div>
      )}

      {mode === "controls" && (
        <div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
          <Card className="border-border bg-card shadow-none"><CardHeader><CardTitle>Beta feature toggles</CardTitle></CardHeader><CardContent className="space-y-3">{features.map((feature) => <div key={feature.id} className="flex items-center justify-between gap-4 border border-border bg-background p-4"><div><div className="flex items-center gap-2"><Flag className="h-4 w-4 text-info" /><span className="font-medium">{feature.name}</span><Badge variant="outline" className={statusClass(feature.risk_level)}>{feature.risk_level}</Badge></div><p className="mt-1 text-sm text-muted-foreground">{feature.description}</p><div className="mt-2 font-mono text-xs text-muted-foreground">{feature.feature_key}</div></div><Switch checked={feature.globally_enabled} onCheckedChange={(checked) => setFeatures((current) => current.map((item) => item.id === feature.id ? { ...item, globally_enabled: checked } : item))} /></div>)}</CardContent></Card>
          <Card className="border-border bg-card shadow-none"><CardHeader><CardTitle>Support mode guardrails</CardTitle></CardHeader><CardContent className="space-y-4"><div className="border border-success/30 bg-success/10 p-4"><div className="flex items-center gap-2 font-medium text-success"><CheckCircle2 className="h-4 w-4" /> Read-only tenant visibility</div><p className="mt-2 text-sm text-muted-foreground">Nzube staff can inspect Policy Mesh inheritance, SCL snippets, and certification state without mutating customer data.</p></div>{organizations.map((org) => <div key={org.id} className="flex items-center justify-between border border-border bg-background p-3"><div><div className="font-medium">{org.name}</div><div className="text-xs text-muted-foreground">Support scope: policy mesh only</div></div><Button variant="outline" size="sm" className="gap-2"><ToggleRight className="h-4 w-4" /> View</Button></div>)}</CardContent></Card>
        </div>
      )}
    </div>
  );
}
