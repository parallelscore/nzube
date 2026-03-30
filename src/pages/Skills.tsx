import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sparkles, Plus, Search, Building2, Users, User, Link2 } from "lucide-react";
import { toast } from "sonner";

const tierConfig = {
  org: { label: "Org DNA", icon: Building2, color: "bg-primary/10 text-primary" },
  methodology: { label: "Team Playbook", icon: Users, color: "bg-blue-500/10 text-blue-500" },
  personal: { label: "Individual Edge", icon: User, color: "bg-emerald-500/10 text-emerald-500" },
};

const categoryOptions = [
  "Brand Voice", "Deployment", "Calendar", "Communication",
  "Data Handling", "Customer Interaction", "Security", "Compliance", "General",
];

export default function Skills() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [activeTier, setActiveTier] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    name: "", description: "", tier: "org" as "org" | "methodology" | "personal",
    category: "General", status: "draft" as "draft" | "active" | "archived",
  });

  const { data: skills = [], isLoading } = useQuery({
    queryKey: ["skills"],
    queryFn: async () => {
      const { data, error } = await supabase.from("skills").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: certifications = [] } = useQuery({
    queryKey: ["skill_certifications"],
    queryFn: async () => {
      const { data, error } = await supabase.from("skill_certifications").select("*");
      if (error) throw error;
      return data;
    },
  });

  const createSkill = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("skills").insert([{
        name: form.name,
        description: form.description,
        tier: form.tier as any,
        category: form.category,
        status: form.status as any,
        created_by: user?.id,
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skills"] });
      setCreateOpen(false);
      setForm({ name: "", description: "", tier: "org", category: "General", status: "draft" });
      toast.success("Skill created");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const newStatus = status === "active" ? "draft" : "active";
      const { error } = await supabase.from("skills").update({ status: newStatus }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skills"] });
      toast.success("Status updated");
    },
  });

  const filtered = skills.filter((s: any) => {
    const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase()) || (s.description || "").toLowerCase().includes(search.toLowerCase());
    const matchesTier = activeTier === "all" || s.tier === activeTier;
    return matchesSearch && matchesTier;
  });

  const counts = {
    all: skills.length,
    org: skills.filter((s: any) => s.tier === "org").length,
    methodology: skills.filter((s: any) => s.tier === "methodology").length,
    personal: skills.filter((s: any) => s.tier === "personal").length,
  };

  const getCertCount = (skillId: string) =>
    certifications.filter((c: any) => c.skill_id === skillId && c.status === "active").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" /> Skill Registry
          </h1>
          <p className="text-muted-foreground mt-1">
            Define permissioned behaviors across your three-tier skill hierarchy
          </p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> New Skill</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Skill</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Brand Voice Compliance" />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What does this skill govern?" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Tier</Label>
                  <Select value={form.tier} onValueChange={(v) => setForm({ ...form, tier: v as any })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="org">Org DNA</SelectItem>
                      <SelectItem value="methodology">Team Playbook</SelectItem>
                      <SelectItem value="personal">Individual Edge</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={() => createSkill.mutate()} disabled={!form.name.trim() || createSkill.isPending} className="w-full">
                {createSkill.isPending ? "Creating..." : "Create Skill"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(["org", "methodology", "personal"] as const).map((tier) => {
          const config = tierConfig[tier];
          const Icon = config.icon;
          return (
            <Card key={tier} className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setActiveTier(tier)}>
              <CardContent className="pt-4 pb-4 flex items-center gap-4">
                <div className={`p-3 rounded-lg ${config.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{config.label}</p>
                  <p className="text-2xl font-bold">{counts[tier]}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search skills..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Tabs value={activeTier} onValueChange={setActiveTier}>
          <TabsList>
            <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
            <TabsTrigger value="org">Org DNA</TabsTrigger>
            <TabsTrigger value="methodology">Playbook</TabsTrigger>
            <TabsTrigger value="personal">Personal</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Skill</TableHead>
              <TableHead>Tier</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Certified Agents</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Linked Policies</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No skills found. Create your first skill to get started.</TableCell></TableRow>
            ) : (
              filtered.map((skill: any) => {
                const config = tierConfig[skill.tier as keyof typeof tierConfig];
                const Icon = config.icon;
                const linkedCount = (skill.linked_policy_ids || []).length;
                return (
                  <TableRow key={skill.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{skill.name}</p>
                        {skill.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{skill.description}</p>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={config.color}>
                        <Icon className="h-3 w-3 mr-1" />{config.label}
                      </Badge>
                    </TableCell>
                    <TableCell><span className="text-sm">{skill.category}</span></TableCell>
                    <TableCell><span className="text-sm font-medium">{getCertCount(skill.id)}</span></TableCell>
                    <TableCell>
                      <Badge variant={skill.status === "active" ? "default" : "secondary"}>
                        {skill.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {linkedCount > 0 ? (
                        <span className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Link2 className="h-3 w-3" /> {linkedCount}
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button size="sm" variant="ghost" onClick={() => toggleStatus.mutate({ id: skill.id, status: skill.status })}>
                        {skill.status === "active" ? "Deactivate" : "Activate"}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
