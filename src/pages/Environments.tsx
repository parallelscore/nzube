import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useEnvironment, type Environment } from "@/hooks/useEnvironment";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Server, Eye, Shield, ShieldOff, GitBranch } from "lucide-react";

export default function Environments() {
  const { environments, refetch } = useEnvironment();
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Environment | null>(null);
  const [shadowCounts, setShadowCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const fetchShadowCounts = async () => {
      const { data } = await supabase
        .from("change_requests")
        .select("environment_id")
        .eq("shadow_mode", true)
        .not("shadow_original_status", "is", null);
      if (data) {
        const counts: Record<string, number> = {};
        data.forEach((r) => {
          if (r.environment_id) {
            counts[r.environment_id] = (counts[r.environment_id] || 0) + 1;
          }
        });
        setShadowCounts(counts);
      }
    };
    fetchShadowCounts();
  }, [environments]);

  // Form state
  const [name, setName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [criticality, setCriticality] = useState<"critical" | "high" | "medium" | "low">("medium");
  const [color, setColor] = useState("#6366F1");
  const [icon, setIcon] = useState("🔹");
  const [autoApprove, setAutoApprove] = useState(false);
  const [governanceMode, setGovernanceMode] = useState<"enforce" | "shadow">("enforce");
  const [approvers, setApprovers] = useState("");
  const [parentEnvironmentId, setParentEnvironmentId] = useState<string | null>(null);

  const resetForm = () => {
    setName(""); setDisplayName(""); setDescription("");
    setCriticality("medium"); setColor("#6366F1"); setIcon("🔹");
    setAutoApprove(false); setGovernanceMode("enforce"); setApprovers("");
    setParentEnvironmentId(null);
  };

  const openCreate = () => {
    resetForm();
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (env: Environment) => {
    setEditing(env);
    setName(env.name);
    setDisplayName(env.display_name || "");
    setDescription(env.description || "");
    setCriticality(env.criticality);
    setColor(env.color || "#6366F1");
    setIcon(env.icon || "🔹");
    setAutoApprove(env.auto_approve_enabled);
    setGovernanceMode(env.governance_mode || "enforce");
    setApprovers((env.require_approval_from || []).join(", "));
    setParentEnvironmentId(env.parent_environment_id || null);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    const payload = {
      name: name.toLowerCase().replace(/\s+/g, "_"),
      display_name: displayName || name,
      description,
      criticality,
      color,
      icon,
      auto_approve_enabled: autoApprove,
      governance_mode: governanceMode,
      require_approval_from: approvers.split(",").map((s) => s.trim()).filter(Boolean),
      parent_environment_id: parentEnvironmentId || null,
    };

    if (editing) {
      const { error } = await supabase.from("environments").update(payload as any).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Environment updated" });
    } else {
      const { error } = await supabase.from("environments").insert(payload as any);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Environment created" });
    }
    setDialogOpen(false);
    refetch();
  };

  const handleDelete = async (env: Environment) => {
    if (!confirm(`Delete environment "${env.display_name || env.name}"?`)) return;
    const { error } = await supabase.from("environments").delete().eq("id", env.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Environment deleted" });
    refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Environments</h1>
          <p className="text-sm text-muted-foreground">Configure deployment environments and their governance rules</p>
        </div>
        {isAdmin && (
          <Button className="gap-2" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add Environment
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {environments.map((env) => (
          <Card key={env.id} className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span
                    className="inline-block w-3 h-3 rounded-full"
                    style={{ backgroundColor: env.color || "#6366F1" }}
                  />
                  {env.display_name || env.name}
                </span>
                {isAdmin && (
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(env)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(env)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {env.description && (
                <p className="text-sm text-muted-foreground">{env.description}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {env.parent_environment_id && (
                  <Badge variant="outline" className="text-xs">
                    <GitBranch className="h-3 w-3 mr-1" />
                    Inherits from: {environments.find(e => e.id === env.parent_environment_id)?.display_name || environments.find(e => e.id === env.parent_environment_id)?.name || "Unknown"}
                  </Badge>
                )}
                <Badge
                  variant={env.governance_mode === "shadow" ? "secondary" : "outline"}
                  className={`text-xs ${env.governance_mode === "shadow" ? "bg-amber-500/15 text-amber-400 border-amber-500/30" : ""}`}
                >
                  {env.governance_mode === "shadow" ? <><Eye className="h-3 w-3 mr-1" /> Shadow</> : <><Shield className="h-3 w-3 mr-1" /> Enforce</>}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {env.icon} {env.criticality} criticality
                </Badge>
                <Badge variant="outline" className="text-xs">
                  Auto-approve: {env.auto_approve_enabled ? "On" : "Off"}
                </Badge>
                {env.governance_mode === "shadow" && (shadowCounts[env.id] || 0) > 0 && (
                  <Badge
                    variant="secondary"
                    className="text-xs bg-destructive/15 text-destructive border-destructive/30"
                  >
                    <ShieldOff className="h-3 w-3 mr-1" />
                    {shadowCounts[env.id]} Would Have Blocked
                  </Badge>
                )}
              </div>
              {env.require_approval_from && env.require_approval_from.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Requires approval from: {env.require_approval_from.join(", ")}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md bg-card border-border">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Environment" : "Create Environment"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name (slug)</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="production" className="bg-secondary" />
              </div>
              <div className="space-y-2">
                <Label>Display Name</Label>
                <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Production" className="bg-secondary" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="bg-secondary" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Criticality</Label>
                <Select value={criticality} onValueChange={(v) => setCriticality(v as any)}>
                  <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Color</Label>
                <Input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="bg-secondary h-10" />
              </div>
              <div className="space-y-2">
                <Label>Icon</Label>
                <Input value={icon} onChange={(e) => setIcon(e.target.value)} className="bg-secondary" />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label>Auto-Approve Low Risk</Label>
              <Switch checked={autoApprove} onCheckedChange={setAutoApprove} />
            </div>
            <div className="space-y-2">
              <Label>Governance Mode</Label>
              <Select value={governanceMode} onValueChange={(v) => setGovernanceMode(v as "enforce" | "shadow")}>
                <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="enforce">
                    <span className="flex items-center gap-2"><Shield className="h-3.5 w-3.5" /> Enforce — Block violations</span>
                  </SelectItem>
                  <SelectItem value="shadow">
                    <span className="flex items-center gap-2"><Eye className="h-3.5 w-3.5" /> Shadow — Observe only</span>
                  </SelectItem>
                </SelectContent>
              </Select>
              {governanceMode === "shadow" && (
                <p className="text-xs text-amber-400">Shadow mode evaluates policies but always approves. Violations appear as "Would Have Blocked" alerts in the dashboard.</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Parent Environment (inherits policies)</Label>
              <Select value={parentEnvironmentId || "none"} onValueChange={(v) => setParentEnvironmentId(v === "none" ? null : v)}>
                <SelectTrigger className="bg-secondary"><SelectValue placeholder="None (root)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (root environment)</SelectItem>
                  {environments
                    .filter((e) => e.id !== editing?.id)
                    .map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        <span className="flex items-center gap-2">
                          <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: e.color || "#6366F1" }} />
                          {e.display_name || e.name}
                        </span>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Child environments inherit safety and compliance policies from their parent. Culture policies can be overridden locally.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Required Approvers (comma-separated emails/roles)</Label>
              <Input value={approvers} onChange={(e) => setApprovers(e.target.value)} className="bg-secondary" placeholder="admin, security@company.com" />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} disabled={!name}>Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
