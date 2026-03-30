import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, Plus, Search } from "lucide-react";
import { toast } from "sonner";

const seniorityLevels = [
  { value: "executive", label: "Executive", color: "bg-amber-500/10 text-amber-600" },
  { value: "director", label: "Director", color: "bg-purple-500/10 text-purple-500" },
  { value: "manager", label: "Manager", color: "bg-blue-500/10 text-blue-500" },
  { value: "senior", label: "Senior", color: "bg-emerald-500/10 text-emerald-500" },
  { value: "mid", label: "Mid-Level", color: "bg-sky-500/10 text-sky-500" },
  { value: "junior", label: "Junior", color: "bg-orange-500/10 text-orange-500" },
  { value: "intern", label: "Intern", color: "bg-muted text-muted-foreground" },
];

const departments = ["Engineering", "Product", "Marketing", "Sales", "Support", "Finance", "Legal", "HR", "Operations"];

export default function SocialGraph() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    display_name: "", title: "", department: "Engineering", seniority_level: "mid" as string,
  });

  const { data: members = [], isLoading } = useQuery({
    queryKey: ["social_graph_context"],
    queryFn: async () => {
      const { data, error } = await supabase.from("social_graph_context").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createMember = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("social_graph_context").insert([{
        display_name: form.display_name,
        title: form.title,
        department: form.department,
        seniority_level: form.seniority_level as any,
        user_id: user?.id || crypto.randomUUID(),
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["social_graph_context"] });
      setCreateOpen(false);
      setForm({ display_name: "", title: "", department: "Engineering", seniority_level: "mid" });
      toast.success("Team member added");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = members.filter((m: any) =>
    m.display_name.toLowerCase().includes(search.toLowerCase()) ||
    (m.title || "").toLowerCase().includes(search.toLowerCase()) ||
    (m.department || "").toLowerCase().includes(search.toLowerCase())
  );

  const deptCounts = departments.reduce((acc, dept) => {
    acc[dept] = members.filter((m: any) => m.department === dept).length;
    return acc;
  }, {} as Record<string, number>);

  const activeDepts = Object.entries(deptCounts).filter(([, count]) => count > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" /> Social Graph
          </h1>
          <p className="text-muted-foreground mt-1">
            Define team context so agents understand seniority, departments, and reporting chains
          </p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Add Member</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Team Member</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Name</Label>
                <Input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} placeholder="Jane Smith" />
              </div>
              <div>
                <Label>Title</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="VP of Engineering" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Department</Label>
                  <Select value={form.department} onValueChange={(v) => setForm({ ...form, department: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {departments.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Seniority</Label>
                  <Select value={form.seniority_level} onValueChange={(v) => setForm({ ...form, seniority_level: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {seniorityLevels.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={() => createMember.mutate()} disabled={!form.display_name.trim() || createMember.isPending} className="w-full">
                {createMember.isPending ? "Adding..." : "Add Member"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Department overview */}
      {activeDepts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {activeDepts.map(([dept, count]) => (
            <Badge key={dept} variant="outline" className="px-3 py-1">
              {dept}: {count}
            </Badge>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search team members..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Seniority</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No team members. Add members to define your social graph.</TableCell></TableRow>
            ) : (
              filtered.map((member: any) => {
                const seniority = seniorityLevels.find((s) => s.value === member.seniority_level);
                return (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">{member.display_name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{member.title || "—"}</TableCell>
                    <TableCell><Badge variant="outline">{member.department || "—"}</Badge></TableCell>
                    <TableCell>
                      <Badge className={seniority?.color || ""} variant="outline">
                        {seniority?.label || member.seniority_level}
                      </Badge>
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
