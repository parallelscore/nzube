import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/StatusBadge";
import { EnvironmentBadge } from "@/components/EnvironmentBadge";
import { Plus, Trash2, GripVertical, ArrowUp, ArrowDown } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type Environment = Database["public"]["Tables"]["environments"]["Row"];
type Team = Database["public"]["Tables"]["teams"]["Row"];

interface ApprovalStep {
  step: number;
  type: "team_lead" | "security_reviewer" | "any_admin" | "specific_user";
  team_id?: string;
  email?: string;
  required: boolean;
}

interface ApprovalChain {
  id: string;
  name: string;
  description: string | null;
  environment_id: string | null;
  risk_level_trigger: string;
  steps: ApprovalStep[];
  require_all_steps: boolean;
  active: boolean;
  created_at: string;
}

const STEP_TYPE_LABELS: Record<string, string> = {
  team_lead: "Team Lead",
  security_reviewer: "Security Reviewer",
  any_admin: "Any Admin",
  specific_user: "Specific User",
};

export default function ApprovalChains() {
  const [chains, setChains] = useState<ApprovalChain[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingChain, setEditingChain] = useState<ApprovalChain | null>(null);
  const { isAdmin } = useAuth();
  const { toast } = useToast();

  // Form state
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formEnvId, setFormEnvId] = useState<string>("none");
  const [formRiskTrigger, setFormRiskTrigger] = useState<string>("high");
  const [formRequireAll, setFormRequireAll] = useState(true);
  const [formSteps, setFormSteps] = useState<ApprovalStep[]>([
    { step: 1, type: "team_lead", required: true },
  ]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [chainRes, envRes, teamRes] = await Promise.all([
      supabase.from("approval_chains").select("*").order("created_at", { ascending: false }),
      supabase.from("environments").select("*"),
      supabase.from("teams").select("*"),
    ]);
    setChains((chainRes.data || []).map((c: any) => ({ ...c, steps: (c.steps as ApprovalStep[]) || [] })));
    setEnvironments(envRes.data || []);
    setTeams(teamRes.data || []);
    setLoading(false);
  };

  const resetForm = () => {
    setFormName("");
    setFormDesc("");
    setFormEnvId("none");
    setFormRiskTrigger("high");
    setFormRequireAll(true);
    setFormSteps([{ step: 1, type: "team_lead", required: true }]);
    setEditingChain(null);
  };

  const openCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEdit = (chain: ApprovalChain) => {
    setEditingChain(chain);
    setFormName(chain.name);
    setFormDesc(chain.description || "");
    setFormEnvId(chain.environment_id || "none");
    setFormRiskTrigger(chain.risk_level_trigger);
    setFormRequireAll(chain.require_all_steps);
    setFormSteps(chain.steps.length > 0 ? chain.steps : [{ step: 1, type: "team_lead", required: true }]);
    setDialogOpen(true);
  };

  const addStep = () => {
    setFormSteps([...formSteps, { step: formSteps.length + 1, type: "any_admin", required: false }]);
  };

  const removeStep = (idx: number) => {
    const updated = formSteps.filter((_, i) => i !== idx).map((s, i) => ({ ...s, step: i + 1 }));
    setFormSteps(updated);
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    const arr = [...formSteps];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    setFormSteps(arr.map((s, i) => ({ ...s, step: i + 1 })));
  };

  const updateStep = (idx: number, patch: Partial<ApprovalStep>) => {
    setFormSteps(formSteps.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const handleSave = async () => {
    if (!formName.trim()) {
      toast({ title: "Name required", variant: "destructive" });
      return;
    }

    const payload = {
      name: formName.trim(),
      description: formDesc.trim() || null,
      environment_id: formEnvId === "none" ? null : formEnvId,
      risk_level_trigger: formRiskTrigger as any,
      steps: formSteps as any,
      require_all_steps: formRequireAll,
    };

    if (editingChain) {
      const { error } = await supabase.from("approval_chains").update(payload).eq("id", editingChain.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Approval chain updated" });
    } else {
      const { error } = await supabase.from("approval_chains").insert(payload);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Approval chain created" });
    }

    setDialogOpen(false);
    resetForm();
    fetchData();
  };

  const toggleActive = async (chain: ApprovalChain) => {
    await supabase.from("approval_chains").update({ active: !chain.active }).eq("id", chain.id);
    fetchData();
  };

  const deleteChain = async (id: string) => {
    await supabase.from("approval_chains").delete().eq("id", id);
    toast({ title: "Chain deleted" });
    fetchData();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Approval Chains</h1>
          <p className="text-sm text-muted-foreground">Configure multi-step approval workflows for change requests</p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-1" /> Create Chain
          </Button>
        )}
      </div>

      {/* Teams Overview */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base text-foreground">Teams</CardTitle>
        </CardHeader>
        <CardContent>
          {teams.length === 0 ? (
            <p className="text-sm text-muted-foreground">No teams configured yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {teams.map((t) => (
                <div key={t.id} className="px-3 py-1.5 rounded-md bg-secondary text-sm text-foreground">
                  {t.name}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Chains Table */}
      <Card className="bg-card border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border">
              <TableHead>Name</TableHead>
              <TableHead>Environment</TableHead>
              <TableHead>Risk Trigger</TableHead>
              <TableHead>Steps</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Active</TableHead>
              {isAdmin && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Loading...</TableCell></TableRow>
            ) : chains.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No approval chains configured</TableCell></TableRow>
            ) : (
              chains.map((chain) => (
                <TableRow key={chain.id} className="border-border">
                  <TableCell className="font-medium text-foreground cursor-pointer hover:underline" onClick={() => openEdit(chain)}>
                    {chain.name}
                  </TableCell>
                  <TableCell>
                    {chain.environment_id ? <EnvironmentBadge environmentId={chain.environment_id} size="sm" /> : <span className="text-muted-foreground text-xs">Any</span>}
                  </TableCell>
                  <TableCell><StatusBadge value={chain.risk_level_trigger} /></TableCell>
                  <TableCell className="text-muted-foreground">{chain.steps.length} step{chain.steps.length !== 1 ? "s" : ""}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{chain.require_all_steps ? "All required" : "Any one"}</TableCell>
                  <TableCell>
                    {isAdmin ? (
                      <Switch checked={chain.active} onCheckedChange={() => toggleActive(chain)} />
                    ) : (
                      <StatusBadge value={chain.active ? "active" : "inactive"} />
                    )}
                  </TableCell>
                  {isAdmin && (
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => deleteChain(chain.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-auto bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">{editingChain ? "Edit" : "Create"} Approval Chain</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Production High-Risk Changes" className="bg-secondary" />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input value={formDesc} onChange={(e) => setFormDesc(e.target.value)} placeholder="Optional description" className="bg-secondary" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Environment</Label>
                <Select value={formEnvId} onValueChange={setFormEnvId}>
                  <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Any Environment</SelectItem>
                    {environments.map((e) => (
                      <SelectItem key={e.id} value={e.id}>{e.display_name || e.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Minimum Risk Trigger</Label>
                <Select value={formRiskTrigger} onValueChange={setFormRiskTrigger}>
                  <SelectTrigger className="bg-secondary"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Require All Steps</Label>
                <div className="flex items-center gap-2 pt-1">
                  <Switch checked={formRequireAll} onCheckedChange={setFormRequireAll} />
                  <span className="text-sm text-muted-foreground">{formRequireAll ? "All must approve" : "Any one is enough"}</span>
                </div>
              </div>
            </div>

            {/* Steps Builder */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">Approval Steps</Label>
                <Button variant="outline" size="sm" onClick={addStep}>
                  <Plus className="h-3 w-3 mr-1" /> Add Step
                </Button>
              </div>

              {formSteps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-2 p-3 rounded-lg bg-secondary border border-border">
                  <div className="flex flex-col items-center gap-1 pt-1">
                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveStep(idx, -1)} disabled={idx === 0}>
                      <ArrowUp className="h-3 w-3" />
                    </Button>
                    <span className="text-xs text-muted-foreground font-mono">{step.step}</span>
                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveStep(idx, 1)} disabled={idx === formSteps.length - 1}>
                      <ArrowDown className="h-3 w-3" />
                    </Button>
                  </div>

                  <div className="flex-1 grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Approver Type</Label>
                      <Select value={step.type} onValueChange={(v: any) => updateStep(idx, { type: v })}>
                        <SelectTrigger className="bg-card h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="team_lead">Team Lead</SelectItem>
                          <SelectItem value="security_reviewer">Security Reviewer</SelectItem>
                          <SelectItem value="any_admin">Any Admin</SelectItem>
                          <SelectItem value="specific_user">Specific User</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {step.type === "team_lead" && (
                      <div className="space-y-1">
                        <Label className="text-xs">Team</Label>
                        <Select value={step.team_id || ""} onValueChange={(v) => updateStep(idx, { team_id: v })}>
                          <SelectTrigger className="bg-card h-8 text-xs"><SelectValue placeholder="Select team" /></SelectTrigger>
                          <SelectContent>
                            {teams.map((t) => (
                              <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {step.type === "specific_user" && (
                      <div className="space-y-1">
                        <Label className="text-xs">User Email</Label>
                        <Input value={step.email || ""} onChange={(e) => updateStep(idx, { email: e.target.value })} placeholder="user@example.com" className="bg-card h-8 text-xs" />
                      </div>
                    )}

                    {(step.type === "security_reviewer" || step.type === "any_admin") && (
                      <div />
                    )}

                    <div className="flex items-end gap-2 col-span-2">
                      <div className="flex items-center gap-2">
                        <Switch checked={step.required} onCheckedChange={(v) => updateStep(idx, { required: v })} />
                        <span className="text-xs text-muted-foreground">Required</span>
                      </div>
                    </div>
                  </div>

                  <Button variant="ghost" size="icon" className="h-6 w-6 mt-1" onClick={() => removeStep(idx)} disabled={formSteps.length <= 1}>
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave}>{editingChain ? "Update" : "Create"} Chain</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
