import { useEffect, useState, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { logAuditEvent } from "@/lib/audit";
import { useAuth } from "@/hooks/useAuth";
import { useEnvironment } from "@/hooks/useEnvironment";
import { useTableControls } from "@/hooks/useTableControls";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StatusBadge } from "@/components/StatusBadge";
import { EnvironmentBadge } from "@/components/EnvironmentBadge";
import { ActivityTimeline } from "@/components/ActivityTimeline";
import { ApprovalProgress } from "@/components/ApprovalProgress";
import { TablePagination } from "@/components/TablePagination";
import { useToast } from "@/hooks/use-toast";
import { exportToCSV, exportToJSON } from "@/lib/export-utils";
import { format } from "date-fns";
import { CheckCircle, XCircle, AlertTriangle, Keyboard, GitPullRequest, Download, DollarSign } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { CostDiffDisplay } from "@/components/CostDiffDisplay";
import { estimateCostDiff } from "@/lib/cost-estimator";
import type { Database } from "@/integrations/supabase/types";

type ChangeRequest = Database["public"]["Tables"]["change_requests"]["Row"];
type PolicyEvaluation = Database["public"]["Tables"]["policy_evaluations"]["Row"];

export default function ChangeRequests() {
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>(searchParams.get("status") || "all");
  const [filterRisk, setFilterRisk] = useState<string>(searchParams.get("risk") || "all");
  const [filterSource, setFilterSource] = useState<string>("all");
  const [selected, setSelected] = useState<ChangeRequest | null>(null);
  const [evaluations, setEvaluations] = useState<(PolicyEvaluation & { policy_name?: string })[]>([]);
  const [reviewNotes, setReviewNotes] = useState("");
  const { isAdmin, user } = useAuth();
  const { toast } = useToast();
  const { selectedEnvironmentId } = useEnvironment();

  const fetchData = async () => {
    const { data } = await supabase.from("change_requests").select("*").order("created_at", { ascending: false });
    setRequests(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const fetchEvaluations = async (crId: string) => {
    const { data } = await supabase
      .from("policy_evaluations")
      .select("*, policies(name)")
      .eq("change_request_id", crId);
    setEvaluations(
      (data || []).map((e: any) => ({ ...e, policy_name: e.policies?.name }))
    );
  };

  const openDetail = (cr: ChangeRequest) => {
    setSelected(cr);
    setReviewNotes(cr.review_notes || "");
    fetchEvaluations(cr.id);
  };

  const handleAction = useCallback(async (action: "approved" | "rejected") => {
    if (!selected || !isAdmin) return;
    if (selected.status !== "pending_review") return;

    // Record approval decision if there's an approval chain
    const chainId = (selected as any).approval_chain_id;
    const currentStep = (selected as any).current_approval_step;
    if (chainId && currentStep && user) {
      await supabase.from("approval_decisions").insert({
        change_request_id: selected.id,
        approval_chain_id: chainId,
        step_number: currentStep,
        approver_id: user.id,
        decision: action === "approved" ? "approved" : "rejected",
        notes: reviewNotes || null,
      });

      // If approved and there are more steps, advance to next step
      if (action === "approved") {
        const { data: chainData } = await supabase.from("approval_chains").select("steps, require_all_steps").eq("id", chainId).single();
        const steps = (chainData?.steps as unknown as any[]) || [];
        const nextStep = currentStep + 1;
        if (chainData?.require_all_steps && nextStep <= steps.length) {
          // Advance to next step, don't finalize yet
          await supabase.from("change_requests").update({
            current_approval_step: nextStep,
            review_notes: reviewNotes,
          }).eq("id", selected.id);
          toast({ title: `Step ${currentStep} approved`, description: `Advancing to step ${nextStep} of ${steps.length}.` });
          setSelected(null);
          fetchData();
          return;
        }
      }
    }

    const { error } = await supabase.from("change_requests").update({
      status: action,
      reviewed_by: user?.id,
      reviewed_at: new Date().toISOString(),
      review_notes: reviewNotes,
    }).eq("id", selected.id);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    const newExecStatus = action === "approved" ? "executed" : "cancelled";
    const newDecision = action === "approved" ? "approved" : "rejected";
    await supabase.from("reasoning_ledger").update({
      execution_status: newExecStatus,
      final_decision: newDecision,
    } as any).eq("change_request_id", selected.id);

    toast({
      title: action === "approved" ? "✅ Change request approved" : "❌ Change request rejected",
      description: `"${selected.title}" has been ${action}. Ledger updated.`,
    });
    await logAuditEvent({
      action: action === "approved" ? "change_request_approved" : "change_request_rejected",
      resourceType: "change_request",
      resourceId: selected.id,
      details: { title: selected.title, reviewNotes },
    });
    setSelected(null);
    fetchData();
  }, [selected, isAdmin, user, reviewNotes, toast]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!selected || selected.status !== "pending_review" || !isAdmin) return;

    const handler = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (e.key === "a") handleAction("approved");
      if (e.key === "r") handleAction("rejected");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selected, isAdmin, handleAction]);

  const filtered = useMemo(() => {
    return requests.filter((cr) => {
      const matchEnv = !selectedEnvironmentId || (cr as any).environment_id === selectedEnvironmentId;
      return (filterStatus === "all" || cr.status === filterStatus)
        && (filterRisk === "all" || cr.risk_level === filterRisk)
        && (filterSource === "all" || cr.source === filterSource)
        && matchEnv;
    });
  }, [requests, filterStatus, filterRisk, filterSource, selectedEnvironmentId]);

  const { search, setSearch, page, setPage, totalPages, totalFiltered, paged } = useTableControls({
    data: filtered,
    searchFields: ["title", "agent_name", "resource_type"] as (keyof ChangeRequest)[],
    pageSize: 20,
  });

  const resultIcon = (r: string) => {
    if (r === "pass") return <CheckCircle className="h-4 w-4 text-success" />;
    if (r === "fail") return <XCircle className="h-4 w-4 text-destructive" />;
    return <AlertTriangle className="h-4 w-4 text-warning" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Change Requests</h1>
          <p className="text-sm text-muted-foreground">{requests.length} total requests</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => exportToCSV(filtered.map(cr => ({ title: cr.title, status: cr.status, risk: cr.risk_level, source: cr.source, agent: cr.agent_name, resource: cr.resource_type, created: cr.created_at })), "change-requests")} className="gap-1.5">
            <Download className="h-4 w-4" /> Export
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40 bg-secondary"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending_review">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="auto_approved">Auto-Approved</SelectItem>
            <SelectItem value="blocked">Blocked</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterRisk} onValueChange={setFilterRisk}>
          <SelectTrigger className="w-36 bg-secondary"><SelectValue placeholder="Risk" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Risk</SelectItem>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterSource} onValueChange={setFilterSource}>
          <SelectTrigger className="w-36 bg-secondary"><SelectValue placeholder="Source" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            <SelectItem value="agent">Agent</SelectItem>
            <SelectItem value="manual">Manual</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <TablePagination
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by title, agent, resource..."
        page={page}
        totalPages={totalPages}
        totalFiltered={totalFiltered}
        totalItems={filtered.length}
        onPageChange={setPage}
      />

      <Card className="bg-card border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border">
              <TableHead>Title</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Environment</TableHead>
              <TableHead>Resource</TableHead>
              <TableHead>Risk</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i} className="border-border">
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : !loading && requests.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="p-0">
                <EmptyState
                  icon={GitPullRequest}
                  title="No change requests yet"
                  description="Change requests appear here when agents submit proposed infrastructure changes for review."
                />
              </TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No change requests match your filters</TableCell></TableRow>
            ) : (
              paged.map((cr) => (
                <TableRow
                  key={cr.id}
                  className="border-border cursor-pointer hover:bg-accent/50"
                  onClick={() => openDetail(cr)}
                >
                  <TableCell className="font-medium text-foreground">{cr.title}</TableCell>
                  <TableCell><StatusBadge value={cr.source} /></TableCell>
                  <TableCell><EnvironmentBadge environmentId={(cr as any).environment_id} size="sm" /></TableCell>
                  <TableCell className="text-muted-foreground font-mono text-xs">{cr.resource_type}</TableCell>
                  <TableCell><StatusBadge value={cr.risk_level} /></TableCell>
                  <TableCell><StatusBadge value={cr.status} /></TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {format(new Date(cr.created_at), "MMM d, HH:mm")}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
        <SheetContent className="w-full sm:max-w-xl bg-card border-border overflow-auto">
          {selected && (
            <div className="space-y-6">
              <SheetHeader>
                <SheetTitle className="text-foreground flex items-center gap-3">
                  {selected.title}
                  <StatusBadge value={selected.status} />
                  <StatusBadge value={selected.risk_level} />
                </SheetTitle>
              </SheetHeader>

              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Request Details</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">Source</span><StatusBadge value={selected.source} /></div>
                    {selected.agent_name && <div className="flex justify-between"><span className="text-muted-foreground">Agent</span><span className="font-mono text-foreground">{selected.agent_name}</span></div>}
                    <div className="flex justify-between"><span className="text-muted-foreground">Resource Type</span><span className="font-mono text-foreground">{selected.resource_type}</span></div>
                  </div>
                  {selected.proposed_config && (
                    <pre className="mt-3 p-3 rounded-lg bg-secondary text-xs font-mono text-foreground overflow-auto max-h-48">
                      {JSON.stringify(selected.proposed_config, null, 2)}
                    </pre>
                  )}
                </div>

                {/* Cost Impact */}
                {selected.proposed_config && selected.resource_type && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Cost Impact</h3>
                    {(() => {
                      const cost = estimateCostDiff(
                        selected.resource_type || "",
                        (selected.proposed_config as Record<string, unknown>) || {},
                        (selected as any).current_config as Record<string, unknown> | null
                      );
                      if (cost.proposed > 0) {
                        return <CostDiffDisplay currentCost={cost.current} proposedCost={cost.proposed} diff={cost.diff} />;
                      }
                      return <p className="text-sm text-muted-foreground">No cost impact (free resource)</p>;
                    })()}
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-2">Policy Evaluation Results</h3>
                  {evaluations.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No evaluations recorded</p>
                  ) : (
                    <div className="space-y-2">
                      {evaluations.map((ev) => (
                        <div key={ev.id} className="flex items-start gap-2 p-2 rounded-lg bg-secondary">
                          {resultIcon(ev.result)}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">{ev.policy_name || "Policy"}</p>
                            <p className="text-xs text-muted-foreground">{ev.reasoning}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Approval Progress */}
                {(selected as any).approval_chain_id && (
                  <ApprovalProgress
                    changeRequestId={selected.id}
                    approvalChainId={(selected as any).approval_chain_id}
                    currentStep={(selected as any).current_approval_step}
                    approvalStatus={(selected as any).approval_status}
                  />
                )}

                {/* Activity Timeline */}
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground mb-3">Activity Log</h3>
                  <ActivityTimeline cr={selected} />
                </div>

                {selected.status === "pending_review" && isAdmin && (
                  <div className="space-y-3 pt-4 border-t border-border">
                    <h3 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      Actions
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground/60 font-normal">
                        <Keyboard className="h-3 w-3" /> <kbd className="px-1 py-0.5 rounded bg-secondary text-[10px]">A</kbd> approve
                        <kbd className="px-1 py-0.5 rounded bg-secondary text-[10px] ml-1">R</kbd> reject
                      </span>
                    </h3>
                    <Textarea
                      placeholder="Review notes..."
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      className="bg-secondary"
                    />
                    <div className="flex gap-2">
                      <Button onClick={() => handleAction("approved")} className="bg-success hover:bg-success/90 text-success-foreground flex-1">
                        Approve
                      </Button>
                      <Button onClick={() => handleAction("rejected")} variant="destructive" className="flex-1">
                        Reject
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
