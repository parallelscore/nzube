import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { format, formatDistanceToNow } from "date-fns";
import {
  Eye, ShieldAlert, Send, Plus, Trash2, ChevronDown, ChevronRight, AlertTriangle, ShieldOff, Clock, Loader2, Users, BarChart3
} from "lucide-react";

interface Digest {
  id: string;
  generated_at: string;
  period_start: string;
  period_end: string;
  summary: any;
  total_shadow_violations: number;
  total_would_have_blocked: number;
  recipient_count: number;
  trigger_type: string;
}

interface Recipient {
  id: string;
  email: string;
  name: string | null;
  active: boolean;
  created_at: string;
}

export default function ShadowDigest() {
  const { isAdmin } = useAuth();
  const [digests, setDigests] = useState<Digest[]>([]);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [recipientDialogOpen, setRecipientDialogOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");

  const fetchData = async () => {
    const [digestRes, recipientRes] = await Promise.all([
      supabase.from("shadow_digests").select("*").order("generated_at", { ascending: false }).limit(20),
      supabase.from("digest_recipients").select("*").order("created_at", { ascending: false }),
    ]);
    setDigests((digestRes.data as Digest[]) || []);
    setRecipients((recipientRes.data as Recipient[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const generateDigest = async () => {
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("shadow-digest", {
        body: { trigger_type: "manual" },
      });
      if (error) throw error;
      toast.success(`Digest generated: ${data.digest.total_shadow_violations} shadow violations found`);
      fetchData();
    } catch (e: any) {
      toast.error("Failed to generate digest: " + (e.message || "Unknown error"));
    } finally {
      setGenerating(false);
    }
  };

  const addRecipient = async () => {
    if (!newEmail.trim()) return;
    const { error } = await supabase.from("digest_recipients").insert({
      email: newEmail.trim(),
      name: newName.trim() || null,
    });
    if (error) {
      toast.error("Failed to add recipient");
    } else {
      toast.success("Recipient added");
      setNewEmail("");
      setNewName("");
      fetchData();
    }
  };

  const removeRecipient = async (id: string) => {
    await supabase.from("digest_recipients").delete().eq("id", id);
    toast.success("Recipient removed");
    fetchData();
  };

  const toggleRecipient = async (id: string, active: boolean) => {
    await supabase.from("digest_recipients").update({ active: !active }).eq("id", id);
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Eye className="h-6 w-6 text-amber-500" />
            Shadow Mode Digest
          </h1>
          <p className="text-muted-foreground mt-1">
            Daily summary of "Would Have Blocked" alerts from shadow environments
          </p>
        </div>
        <div className="flex gap-2">
          <Dialog open={recipientDialogOpen} onOpenChange={setRecipientDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Users className="h-4 w-4 mr-1" /> Recipients ({recipients.filter(r => r.active).length})
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Digest Recipients</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {isAdmin && (
                  <div className="flex gap-2">
                    <Input placeholder="Name" value={newName} onChange={e => setNewName(e.target.value)} className="w-1/3" />
                    <Input placeholder="Email" value={newEmail} onChange={e => setNewEmail(e.target.value)} className="flex-1" />
                    <Button size="sm" onClick={addRecipient} disabled={!newEmail.trim()}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                {recipients.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No recipients configured</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {recipients.map(r => (
                      <div key={r.id} className="flex items-center justify-between p-2 rounded-md border border-border">
                        <div className="flex items-center gap-2">
                          <button onClick={() => toggleRecipient(r.id, r.active)} className="text-xs">
                            <Badge variant={r.active ? "default" : "secondary"}>{r.active ? "Active" : "Paused"}</Badge>
                          </button>
                          <div>
                            <p className="text-sm font-medium text-foreground">{r.name || r.email}</p>
                            {r.name && <p className="text-xs text-muted-foreground">{r.email}</p>}
                          </div>
                        </div>
                        {isAdmin && (
                          <Button variant="ghost" size="icon" onClick={() => removeRecipient(r.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>

          {isAdmin && (
            <Button onClick={generateDigest} disabled={generating}>
              {generating ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Send className="h-4 w-4 mr-1" />}
              Generate Digest
            </Button>
          )}
        </div>
      </div>

      {/* Digest History */}
      {digests.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Eye className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-medium text-foreground">No digests yet</h3>
            <p className="text-sm text-muted-foreground mt-1">Generate your first shadow mode digest to see violations summary</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {digests.map(digest => {
            const summary = digest.summary as any;
            const isExpanded = expandedId === digest.id;

            return (
              <Collapsible key={digest.id} open={isExpanded} onOpenChange={() => setExpandedId(isExpanded ? null : digest.id)}>
                <Card>
                  <CollapsibleTrigger className="w-full">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                          <div className="text-left">
                            <CardTitle className="text-base">
                              Shadow Digest — {format(new Date(digest.generated_at), "MMM d, yyyy 'at' h:mm a")}
                            </CardTitle>
                            <CardDescription>
                              {format(new Date(digest.period_start), "MMM d HH:mm")} → {format(new Date(digest.period_end), "MMM d HH:mm")}
                              {" · "}
                              <Badge variant="outline" className="text-xs">{digest.trigger_type}</Badge>
                            </CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {digest.total_would_have_blocked > 0 && (
                            <Badge variant="destructive" className="flex items-center gap-1">
                              <ShieldOff className="h-3 w-3" />
                              {digest.total_would_have_blocked} blocked
                            </Badge>
                          )}
                          <Badge variant={digest.total_shadow_violations > 0 ? "secondary" : "outline"}>
                            {digest.total_shadow_violations} total
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <CardContent className="pt-0 space-y-4">
                      {/* Summary Cards */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="rounded-lg border border-border p-3">
                          <p className="text-xs text-muted-foreground">Total Violations</p>
                          <p className="text-2xl font-bold text-foreground">{summary.total_shadow_violations}</p>
                        </div>
                        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                          <p className="text-xs text-destructive">Would Have Blocked</p>
                          <p className="text-2xl font-bold text-destructive">{summary.would_have_blocked}</p>
                        </div>
                        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                          <p className="text-xs text-amber-600 dark:text-amber-400">Would Need Review</p>
                          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{summary.would_have_reviewed}</p>
                        </div>
                        <div className="rounded-lg border border-border p-3">
                          <p className="text-xs text-muted-foreground">Recipients</p>
                          <p className="text-2xl font-bold text-foreground">{digest.recipient_count}</p>
                        </div>
                      </div>

                      {/* Risk Breakdown */}
                      {summary.risk_breakdown && (
                        <div>
                          <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-1">
                            <BarChart3 className="h-4 w-4" /> Risk Distribution
                          </h4>
                          <div className="flex gap-2">
                            {Object.entries(summary.risk_breakdown as Record<string, number>).map(([level, count]) => (
                              <Badge key={level} variant="outline" className="text-xs">
                                {level}: {count as number}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Environment Breakdown */}
                      {summary.environment_breakdown?.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-foreground mb-2">By Environment</h4>
                          <div className="flex flex-wrap gap-2">
                            {summary.environment_breakdown.map((env: any, i: number) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                {env.environment_name}: {env.blocked} blocked, {env.reviewed} reviewed
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Top Agents */}
                      {summary.top_agents?.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-foreground mb-2">Top Agents</h4>
                          <div className="flex flex-wrap gap-2">
                            {summary.top_agents.map((a: any, i: number) => (
                              <Badge key={i} variant="secondary" className="text-xs">
                                {a.name}: {a.count} violation{a.count > 1 ? "s" : ""}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Violation Details */}
                      {summary.violations?.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-1">
                            <AlertTriangle className="h-4 w-4" /> Violation Details
                          </h4>
                          <div className="rounded-md border border-border overflow-hidden">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Title</TableHead>
                                  <TableHead>Agent</TableHead>
                                  <TableHead>Risk</TableHead>
                                  <TableHead>Would Have</TableHead>
                                  <TableHead>Time</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {summary.violations.map((v: any) => (
                                  <TableRow key={v.id}>
                                    <TableCell className="font-medium text-foreground">{v.title}</TableCell>
                                    <TableCell className="text-muted-foreground">{v.agent}</TableCell>
                                    <TableCell>
                                      <Badge variant={v.risk_level === "high" ? "destructive" : v.risk_level === "medium" ? "secondary" : "outline"} className="text-xs">
                                        {v.risk_level}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>
                                      <Badge variant={v.shadow_original_status === "blocked" ? "destructive" : "secondary"} className="text-xs">
                                        {v.shadow_original_status === "blocked" ? "Blocked" : "Review"}
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="text-xs text-muted-foreground">
                                      {formatDistanceToNow(new Date(v.created_at), { addSuffix: true })}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
            );
          })}
        </div>
      )}
    </div>
  );
}
