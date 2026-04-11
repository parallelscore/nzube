import { useEffect, useState, useMemo } from "react";
import { ContextualTip } from "@/components/ContextualTip";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/audit";
import { useAuth } from "@/hooks/useAuth";
import { useEnvironment } from "@/hooks/useEnvironment";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/StatusBadge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, BookTemplate, Sparkles, Shield, Code, Layers, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { policyTemplates } from "@/lib/seed-data";
import { AIPolicyDialog } from "@/components/AIPolicyDialog";
import { EnvironmentMultiSelect } from "@/components/EnvironmentMultiSelect";
import { EnvironmentChips } from "@/components/EnvironmentBadge";
import type { Database } from "@/integrations/supabase/types";
import { format } from "date-fns";
import {
  type Expression,
  type ExpressionOperator,
  EXPRESSION_OPERATORS,
  isExpressionRule,
} from "@/lib/policy-expression-engine";

type Policy = Database["public"]["Tables"]["policies"]["Row"];
type PolicyInsert = Database["public"]["Tables"]["policies"]["Insert"];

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

function ExpressionRow({
  expr,
  onChange,
  onRemove,
}: {
  expr: Expression;
  onChange: (e: Expression) => void;
  onRemove: () => void;
}) {
  const opDef = EXPRESSION_OPERATORS.find(o => o.value === expr.operator);
  return (
    <div className="flex items-start gap-2">
      <div className="flex-1 space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <Input
            value={expr.field}
            onChange={(e) => onChange({ ...expr, field: e.target.value })}
            placeholder="$.tags.Environment"
            className="bg-secondary text-xs font-mono"
          />
          <Select value={expr.operator} onValueChange={(v) => onChange({ ...expr, operator: v as ExpressionOperator })}>
            <SelectTrigger className="bg-secondary text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {EXPRESSION_OPERATORS.map(o => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {opDef?.needsValue !== false ? (
            <Input
              value={typeof expr.value === "string" ? expr.value : JSON.stringify(expr.value ?? "")}
              onChange={(e) => {
                let val: unknown = e.target.value;
                if (val === "true") val = true;
                else if (val === "false") val = false;
                else if (!isNaN(Number(val)) && val !== "") val = Number(val);
                onChange({ ...expr, value: val });
              }}
              placeholder="value"
              className="bg-secondary text-xs font-mono"
            />
          ) : (
            <div />
          )}
        </div>
      </div>
      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onRemove}>
        <Trash2 className="h-3 w-3" />
      </Button>
    </div>
  );
}

function PolicyForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Partial<PolicyInsert>;
  onSave: (p: PolicyInsert) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [tier, setTier] = useState<"safety" | "compliance" | "culture">(initial?.tier || "compliance");
  const [severity, setSeverity] = useState<"critical" | "high" | "medium" | "low">(initial?.severity || "medium");
  const [status, setStatus] = useState<"active" | "draft">(
    initial?.status === "active" ? "active" : "draft"
  );
  const [tagsInput, setTagsInput] = useState((initial?.tags || []).join(", "));
  const rl = initial?.rule_logic as Record<string, any> | null;
  
  // Determine if this is an expression-based rule
  const hasExpressions = rl && isExpressionRule(rl);
  const [mode, setMode] = useState<"simple" | "expression">(hasExpressions ? "expression" : "simple");
  
  // Simple mode state
  const [resourceType, setResourceType] = useState(rl?.resource_type || "ec2_instance");
  const [condition, setCondition] = useState(rl?.condition || "must_have_tag");
  const [operator, setOperator] = useState(rl?.operator || "equals");
  const [ruleValue, setRuleValue] = useState(rl?.value || "");
  
  // Expression mode state
  const [expressions, setExpressions] = useState<Expression[]>(
    hasExpressions ? (rl as any).expressions : [{ field: "", operator: "equals" as ExpressionOperator, value: "" }]
  );
  const [logic, setLogic] = useState<"AND" | "OR">(rl?.logic || "AND");
  
  const [showTemplates, setShowTemplates] = useState(false);
  const [applicableEnvironments, setApplicableEnvironments] = useState<string[]>(
    (initial as any)?.applicable_environments || []
  );

  const applyTemplate = (idx: number) => {
    const t = policyTemplates[idx];
    setName(t.name);
    setDescription(t.description || "");
    setTier(t.tier!);
    setSeverity(t.severity!);
    setStatus(t.status === "active" ? "active" : "draft");
    setTagsInput((t.tags || []).join(", "));
    const tr = t.rule_logic as Record<string, string>;
    setResourceType(tr.resource_type);
    setCondition(tr.condition);
    setOperator(tr.operator);
    setRuleValue(tr.value);
    setMode("simple");
    setShowTemplates(false);
  };

  const addExpression = () => {
    setExpressions([...expressions, { field: "", operator: "equals" as ExpressionOperator, value: "" }]);
  };

  const handleSave = () => {
    if (!name.trim()) return;
    if (name.trim().length > 200) return;
    
    const ruleLogic = mode === "expression"
      ? { resource_type: resourceType, expressions, logic }
      : { resource_type: resourceType, condition, operator, value: ruleValue };
    
    onSave({
      name: name.trim(),
      description: description.trim(),
      tier,
      severity,
      status,
      tags: tagsInput.split(",").map((t) => t.trim()).filter(Boolean),
      rule_logic: ruleLogic,
      applicable_environments: applicableEnvironments.length > 0 ? applicableEnvironments : null,
    } as any);
  };

  return (
    <div className="space-y-4 max-h-[70vh] overflow-auto pr-2">
      {!showTemplates ? (
        <>
          <Button variant="outline" size="sm" onClick={() => setShowTemplates(true)} className="gap-2">
            <BookTemplate className="h-4 w-4" /> Start from Template
          </Button>

          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-secondary" />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="bg-secondary" placeholder="Describe this policy in plain language" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tier</Label>
              <Select value={tier} onValueChange={(v) => setTier(v as "safety" | "compliance" | "culture")}>
                <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="safety">Safety</SelectItem>
                  <SelectItem value="compliance">Compliance</SelectItem>
                  <SelectItem value="culture">Culture</SelectItem>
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
            <Input value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} className="bg-secondary" placeholder="SOC2, AWS, S3" />
          </div>

          <div className="border border-border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground">Rule Builder</p>
              <div className="flex items-center gap-2">
                <Button
                  variant={mode === "simple" ? "default" : "outline"}
                  size="sm"
                  className="text-xs gap-1 h-7"
                  onClick={() => setMode("simple")}
                >
                  <Layers className="h-3 w-3" /> Simple
                </Button>
                <Button
                  variant={mode === "expression" ? "default" : "outline"}
                  size="sm"
                  className="text-xs gap-1 h-7"
                  onClick={() => setMode("expression")}
                >
                  <Code className="h-3 w-3" /> Expression
                </Button>
              </div>
            </div>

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

            {mode === "simple" ? (
              <div className="grid grid-cols-3 gap-3">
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
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Label className="text-xs">Combine expressions with</Label>
                  <Select value={logic} onValueChange={(v) => setLogic(v as "AND" | "OR")}>
                    <SelectTrigger className="w-20 h-7 text-xs bg-secondary"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="AND">AND</SelectItem>
                      <SelectItem value="OR">OR</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  {expressions.map((expr, i) => (
                    <ExpressionRow
                      key={i}
                      expr={expr}
                      onChange={(updated) => {
                        const next = [...expressions];
                        next[i] = updated;
                        setExpressions(next);
                      }}
                      onRemove={() => setExpressions(expressions.filter((_, j) => j !== i))}
                    />
                  ))}
                </div>
                <Button variant="outline" size="sm" className="text-xs gap-1" onClick={addExpression}>
                  <Plus className="h-3 w-3" /> Add Expression
                </Button>
                <p className="text-xs text-muted-foreground">
                  Use JSONPath: <code className="text-primary">$.tags.Environment</code>, <code className="text-primary">$.encrypted</code>, <code className="text-primary">$.resources.limits</code>
                </p>
              </div>
            )}
          </div>

          <EnvironmentMultiSelect
            selected={applicableEnvironments}
            onChange={setApplicableEnvironments}
          />

          <div className="flex items-center gap-3">
            <Label>Active</Label>
            <Switch checked={status === "active"} onCheckedChange={(c) => setStatus(c ? "active" : "draft")} />
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={onCancel}>Cancel</Button>
            <Button onClick={handleSave} disabled={!name}>Save Policy</Button>
          </div>
        </>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">Select a Template</p>
            <Button variant="ghost" size="sm" onClick={() => setShowTemplates(false)}>Back</Button>
          </div>
          {policyTemplates.map((t, i) => (
            <button
              key={i}
              onClick={() => applyTemplate(i)}
              className="w-full text-left p-3 rounded-lg border border-border hover:bg-accent transition-colors"
            >
              <p className="text-sm font-medium text-foreground">{t.name}</p>
              <p className="text-xs text-muted-foreground mt-1">{t.description}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Policies() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterTier, setFilterTier] = useState<string>("all");
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<Policy | null>(null);
  const { isAdmin, user } = useAuth();
  const { toast } = useToast();
  const { selectedEnvironmentId } = useEnvironment();

  const fetchPolicies = async () => {
    const { data } = await supabase.from("policies").select("*").order("created_at", { ascending: false });
    setPolicies(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchPolicies(); }, []);

  const filtered = useMemo(() => {
    return policies.filter((p) => {
      const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.tags || []).some((t) => t.toLowerCase().includes(search.toLowerCase()));
      const matchTier = filterTier === "all" || p.tier === filterTier;
      const matchSeverity = filterSeverity === "all" || p.severity === filterSeverity;
      const matchEnv = !selectedEnvironmentId || !(p as any).applicable_environments || ((p as any).applicable_environments as string[]).includes(selectedEnvironmentId);
      return matchSearch && matchTier && matchSeverity && matchEnv;
    });
  }, [policies, search, filterTier, filterSeverity, selectedEnvironmentId]);

  const handleSave = async (data: PolicyInsert) => {
    if (editingPolicy) {
      const previousState = { name: editingPolicy.name, tier: editingPolicy.tier, severity: editingPolicy.severity, status: editingPolicy.status, tags: editingPolicy.tags };
      const { error } = await supabase.from("policies").update(data).eq("id", editingPolicy.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      const isStatusChange = data.status !== editingPolicy.status;
      if (isStatusChange) {
        await logAuditEvent({ action: data.status === "active" ? "policy_activated" : "policy_deactivated", resourceType: "policy", resourceId: editingPolicy.id, details: { name: data.name }, previousState, newState: { name: data.name, tier: data.tier, severity: data.severity, status: data.status, tags: data.tags } });
      } else {
        await logAuditEvent({ action: "policy_updated", resourceType: "policy", resourceId: editingPolicy.id, details: { name: data.name }, previousState, newState: { name: data.name, tier: data.tier, severity: data.severity, status: data.status, tags: data.tags } });
      }
      toast({ title: "Policy updated" });
    } else {
      const { data: created, error } = await supabase.from("policies").insert({ ...data, created_by: user?.id }).select().single();
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      await logAuditEvent({ action: "policy_created", resourceType: "policy", resourceId: created?.id, details: { name: data.name, tier: data.tier, severity: data.severity }, newState: { name: data.name, tier: data.tier, severity: data.severity, status: data.status, tags: data.tags } });
      toast({ title: "Policy created" });
    }
    setDialogOpen(false);
    setEditingPolicy(null);
    fetchPolicies();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Policy Registry</h1>
          <p className="text-sm text-muted-foreground">{policies.length} policies configured</p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2" onClick={() => setAiDialogOpen(true)}>
              <Sparkles className="h-4 w-4" /> Create with AI
            </Button>
            <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditingPolicy(null); }}>
              <DialogTrigger asChild>
                <Button className="gap-2"><Plus className="h-4 w-4" /> Create Policy</Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg bg-card border-border">
                <DialogHeader>
                  <DialogTitle>{editingPolicy ? "Edit Policy" : "Create Policy"}</DialogTitle>
                </DialogHeader>
                <PolicyForm
                  initial={editingPolicy || undefined}
                  onSave={handleSave}
                  onCancel={() => { setDialogOpen(false); setEditingPolicy(null); }}
                />
              </DialogContent>
            </Dialog>
            <AIPolicyDialog open={aiDialogOpen} onOpenChange={setAiDialogOpen} onSaved={fetchPolicies} />
          </div>
        )}
      </div>

      <ContextualTip tipId="policy_ai" message="Tip: Use 'Create with AI' to write policies in plain language — describe what you want to enforce and IntentOS generates the rule logic." />

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-secondary"
          />
        </div>
        <Select value={filterTier} onValueChange={setFilterTier}>
          <SelectTrigger className="w-36 bg-secondary"><SelectValue placeholder="Tier" /></SelectTrigger>
           <SelectContent>
             <SelectItem value="all">All Tiers</SelectItem>
             <SelectItem value="safety">Safety</SelectItem>
             <SelectItem value="compliance">Compliance</SelectItem>
             <SelectItem value="culture">Culture</SelectItem>
           </SelectContent>
        </Select>
        <Select value={filterSeverity} onValueChange={setFilterSeverity}>
          <SelectTrigger className="w-36 bg-secondary"><SelectValue placeholder="Severity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Severity</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="bg-card border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border">
              <TableHead>Name</TableHead>
              <TableHead>Tier</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Environments</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i} className="border-border">
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : !loading && policies.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="p-0">
                <EmptyState
                  icon={Shield}
                  title="No policies yet"
                  description="Create your first governance policy to start enforcing rules on AI agent actions."
                  action={isAdmin ? { label: "Create Policy", onClick: () => setDialogOpen(true) } : undefined}
                />
              </TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No policies match your filters</TableCell></TableRow>
            ) : (
              filtered.map((p) => (
                <TableRow
                  key={p.id}
                  className="border-border cursor-pointer hover:bg-accent/50"
                  onClick={() => { if (isAdmin) { setEditingPolicy(p); setDialogOpen(true); } }}
                >
                  <TableCell className="font-medium text-foreground">{p.name}</TableCell>
                  <TableCell><StatusBadge value={p.tier} /></TableCell>
                  <TableCell><StatusBadge value={p.severity} /></TableCell>
                  <TableCell><StatusBadge value={p.status} /></TableCell>
                  <TableCell>
                    <EnvironmentChips environmentIds={(p as any).applicable_environments} />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {(p.tags || []).slice(0, 3).map((t) => (
                        <Badge key={t} variant="outline" className="text-xs">{t}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {format(new Date(p.updated_at), "MMM d, yyyy")}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
