import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useEnvironment } from "@/hooks/useEnvironment";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/StatusBadge";
import { EnvironmentBadge } from "@/components/EnvironmentBadge";
import { EmptyState } from "@/components/EmptyState";
import { formatCents } from "@/lib/cost-estimator";
import { LayoutTemplate, Plus, Lock, Unlock, DollarSign } from "lucide-react";

const RESOURCE_TYPES = [
  // AWS
  "ec2_instance", "s3_bucket", "rds_instance", "security_group",
  "iam_role", "vpc", "lambda_function", "ecs_service", "load_balancer",
  // GitHub
  "github_repository", "github_branch_protection", "github_action",
  // Kubernetes
  "k8s_deployment", "k8s_pod", "k8s_service", "k8s_namespace",
  // Stripe
  "stripe_api_key", "stripe_webhook", "stripe_refund",
];

interface Template {
  id: string;
  name: string;
  description: string | null;
  resource_type: string;
  environment_id: string | null;
  version: string;
  locked_fields: Record<string, unknown>;
  configurable_fields: { key: string; label: string; type: string; default: unknown; description?: string }[];
  base_config: Record<string, unknown>;
  estimated_monthly_cost_cents: number;
  active: boolean;
  created_at: string;
}

export default function Templates() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const { isAdmin } = useAuth();
  const { environments } = useEnvironment();
  const { toast } = useToast();

  // Create form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [resourceType, setResourceType] = useState("ec2_instance");
  const [environmentId, setEnvironmentId] = useState("");
  const [version, setVersion] = useState("v1");
  const [lockedFieldsJSON, setLockedFieldsJSON] = useState('{\n  "vpc_id": "vpc-prod-001",\n  "subnet_id": "subnet-private-a",\n  "iam_instance_profile": "ec2-standard-role"\n}');
  const [configurableFieldsJSON, setConfigurableFieldsJSON] = useState('[\n  {"key": "instance_type", "label": "Instance Type", "type": "select", "default": "t3.medium", "description": "Compute instance class"},\n  {"key": "auto_scaling_max", "label": "Max Auto-Scale Nodes", "type": "number", "default": 3, "description": "Maximum auto-scaling capacity"}\n]');
  const [baseConfigJSON, setBaseConfigJSON] = useState('{\n  "encrypted": true,\n  "monitoring": true,\n  "tags": {"managed_by": "nzube"}\n}');
  const [estimatedCost, setEstimatedCost] = useState("30.40");

  const fetchTemplates = async () => {
    const { data } = await supabase.from("infrastructure_templates" as any).select("*").order("created_at", { ascending: false });
    setTemplates((data as unknown as Template[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchTemplates(); }, []);

  const handleCreate = async () => {
    try {
      const locked = JSON.parse(lockedFieldsJSON);
      const configurable = JSON.parse(configurableFieldsJSON);
      const baseConfig = JSON.parse(baseConfigJSON);
      const costCents = Math.round(parseFloat(estimatedCost) * 100);

      const { error } = await supabase.from("infrastructure_templates" as any).insert({
        name,
        description: description || null,
        resource_type: resourceType,
        environment_id: environmentId || null,
        version,
        locked_fields: locked,
        configurable_fields: configurable,
        base_config: baseConfig,
        estimated_monthly_cost_cents: costCents,
      });

      if (error) throw error;
      toast({ title: "Template created" });
      setCreateOpen(false);
      resetForm();
      fetchTemplates();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const resetForm = () => {
    setName(""); setDescription(""); setResourceType("ec2_instance");
    setEnvironmentId(""); setVersion("v1");
  };

  const toggleActive = async (template: Template) => {
    await supabase.from("infrastructure_templates" as any)
      .update({ active: !template.active })
      .eq("id", template.id);
    fetchTemplates();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Infrastructure Templates</h1>
          <p className="text-sm text-muted-foreground">Pre-approved topologies — the "paved road" for agents</p>
        </div>
        {isAdmin && (
          <Button className="gap-2" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Create Template
          </Button>
        )}
      </div>

      <Card className="bg-card border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border">
              <TableHead>Template</TableHead>
              <TableHead>Resource</TableHead>
              <TableHead>Environment</TableHead>
              <TableHead>Version</TableHead>
              <TableHead>Cost Est.</TableHead>
              <TableHead>Fields</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i} className="border-border">
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : templates.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="p-0">
                  <EmptyState
                    icon={LayoutTemplate}
                    title="No templates yet"
                    description="Create pre-approved infrastructure templates to constrain agent configurations."
                  />
                </TableCell>
              </TableRow>
            ) : (
              templates.map((t) => {
                const locked = Object.keys(t.locked_fields || {});
                const configurable = (t.configurable_fields as any[]) || [];
                return (
                  <TableRow
                    key={t.id}
                    className="border-border cursor-pointer hover:bg-accent/50"
                    onClick={() => setSelectedTemplate(t)}
                  >
                    <TableCell>
                      <div>
                        <p className="font-medium text-foreground">{t.name}</p>
                        {t.description && <p className="text-xs text-muted-foreground truncate max-w-[200px]">{t.description}</p>}
                      </div>
                    </TableCell>
                    <TableCell><StatusBadge value={t.resource_type} /></TableCell>
                    <TableCell><EnvironmentBadge environmentId={t.environment_id} size="sm" /></TableCell>
                    <TableCell><Badge variant="outline" className="font-mono text-xs">{t.version}</Badge></TableCell>
                    <TableCell className="font-mono text-sm">{formatCents(t.estimated_monthly_cost_cents)}/mo</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="flex items-center gap-1 text-muted-foreground"><Lock className="h-3 w-3" />{locked.length}</span>
                        <span className="flex items-center gap-1 text-primary"><Unlock className="h-3 w-3" />{configurable.length}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={t.active ? "bg-success/10 text-success border-success/30" : "bg-muted text-muted-foreground"}
                        onClick={(e) => { e.stopPropagation(); if (isAdmin) toggleActive(t); }}
                      >
                        {t.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Template Detail Dialog */}
      <Dialog open={!!selectedTemplate} onOpenChange={() => setSelectedTemplate(null)}>
        <DialogContent className="max-w-2xl bg-card border-border max-h-[85vh] overflow-auto">
          {selectedTemplate && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <LayoutTemplate className="h-5 w-5" />
                  {selectedTemplate.name}
                  <Badge variant="outline" className="font-mono">{selectedTemplate.version}</Badge>
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {selectedTemplate.description && (
                  <p className="text-sm text-muted-foreground">{selectedTemplate.description}</p>
                )}

                <div className="flex gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Resource: </span>
                    <StatusBadge value={selectedTemplate.resource_type} />
                  </div>
                  <div>
                    <span className="text-muted-foreground">Cost: </span>
                    <span className="font-mono text-foreground">{formatCents(selectedTemplate.estimated_monthly_cost_cents)}/mo</span>
                  </div>
                </div>

                {/* Locked Fields */}
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Lock className="h-4 w-4 text-muted-foreground" /> Locked Fields
                    <span className="text-xs text-muted-foreground font-normal">(Human-defined, agent cannot modify)</span>
                  </h3>
                  <div className="space-y-1">
                    {Object.entries(selectedTemplate.locked_fields || {}).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between px-3 py-2 rounded bg-muted/50 border border-border">
                        <span className="font-mono text-xs text-muted-foreground">{key}</span>
                        <span className="font-mono text-xs text-foreground">{JSON.stringify(value)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Configurable Fields */}
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Unlock className="h-4 w-4 text-primary" /> Agent-Controlled Fields
                    <span className="text-xs text-muted-foreground font-normal">(Agent can optimize within bounds)</span>
                  </h3>
                  <div className="space-y-1">
                    {((selectedTemplate.configurable_fields as any[]) || []).map((field: any, i: number) => (
                      <div key={i} className="flex items-center justify-between px-3 py-2 rounded bg-primary/5 border border-primary/20">
                        <div>
                          <span className="font-mono text-xs text-foreground">{field.key}</span>
                          {field.description && <p className="text-[10px] text-muted-foreground">{field.description}</p>}
                        </div>
                        <div className="text-right">
                          <Badge variant="outline" className="text-[10px]">{field.type}</Badge>
                          <p className="text-xs font-mono text-muted-foreground mt-0.5">default: {JSON.stringify(field.default)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Base Config */}
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-foreground">Base Configuration</h3>
                  <pre className="p-3 rounded-lg bg-secondary text-xs font-mono text-foreground overflow-auto max-h-48">
                    {JSON.stringify(selectedTemplate.base_config, null, 2)}
                  </pre>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Template Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl bg-card border-border max-h-[85vh] overflow-auto">
          <DialogHeader><DialogTitle>Create Infrastructure Template</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs">Template Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="RDS-Standard-Prod-v2" className="bg-secondary" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Version</Label>
                <Input value={version} onChange={(e) => setVersion(e.target.value)} className="bg-secondary font-mono" />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="bg-secondary text-sm" placeholder="Standard 3-tier RDS setup with encryption and multi-AZ" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label className="text-xs">Resource Type</Label>
                <Select value={resourceType} onValueChange={setResourceType}>
                  <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RESOURCE_TYPES.map((rt) => <SelectItem key={rt} value={rt}>{rt.replace(/_/g, " ")}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Environment</Label>
                <Select value={environmentId} onValueChange={setEnvironmentId}>
                  <SelectTrigger className="bg-secondary"><SelectValue placeholder="Any" /></SelectTrigger>
                  <SelectContent>
                    {environments.map((e) => <SelectItem key={e.id} value={e.id}>{e.display_name || e.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Est. Monthly Cost (USD)</Label>
                <div className="relative">
                  <DollarSign className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input type="number" step="0.01" value={estimatedCost} onChange={(e) => setEstimatedCost(e.target.value)} className="bg-secondary pl-7 font-mono" />
                </div>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1"><Lock className="h-3 w-3" /> Locked Fields (JSON object)</Label>
              <Textarea value={lockedFieldsJSON} onChange={(e) => setLockedFieldsJSON(e.target.value)} className="bg-secondary font-mono text-xs min-h-[100px]" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1"><Unlock className="h-3 w-3" /> Configurable Fields (JSON array)</Label>
              <Textarea value={configurableFieldsJSON} onChange={(e) => setConfigurableFieldsJSON(e.target.value)} className="bg-secondary font-mono text-xs min-h-[100px]" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Base Configuration (JSON)</Label>
              <Textarea value={baseConfigJSON} onChange={(e) => setBaseConfigJSON(e.target.value)} className="bg-secondary font-mono text-xs min-h-[80px]" />
            </div>
            <Button onClick={handleCreate} className="w-full" disabled={!name}>Create Template</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
