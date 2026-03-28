import { useEffect, useState } from "react";
import { ContextualTip } from "@/components/ContextualTip";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { VerifiedIntentBadge } from "@/components/VerifiedIntentBadge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { TablePagination } from "@/components/TablePagination";
import { useTableControls } from "@/hooks/useTableControls";
import { exportToCSV, exportToJSON } from "@/lib/export-utils";
import { Download, ChevronDown, ChevronRight, FileText, Link2, ShieldCheck, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { logAuditEvent } from "@/lib/audit";
import type { Database } from "@/integrations/supabase/types";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type LedgerEntry = Database["public"]["Tables"]["reasoning_ledger"]["Row"] & {
  change_requests?: { title: string; agent_name?: string } | null;
  intent_payload?: any;
  intent_hash?: string | null;
  intent_signature?: string | null;
  signing_agent_id?: string | null;
};

export default function Ledger() {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchLedger = async () => {
      const { data } = await supabase
        .from("reasoning_ledger")
        .select("*, change_requests(title, agent_name)")
        .order("created_at", { ascending: false });
      setEntries((data as unknown as LedgerEntry[]) || []);
      setLoading(false);
    };
    fetchLedger();
  }, []);

  const exportJSON = () => {
    exportToJSON(entries, "reasoning-ledger");
    toast({ title: "Exported", description: "Ledger exported as JSON" });
  };

  const { search, setSearch, page, setPage, totalPages, totalFiltered, paged } = useTableControls({
    data: entries,
    searchFields: ["intent_summary", "final_decision", "decision_reasoning"] as (keyof LedgerEntry)[],
    pageSize: 20,
  });

  const exportPDF = async () => {
    const doc = new jsPDF({ orientation: "landscape" });
    const now = new Date();
    const dateRange = entries.length > 0
      ? `${format(new Date(entries[entries.length - 1].created_at), "MMM d, yyyy")} – ${format(new Date(entries[0].created_at), "MMM d, yyyy")}`
      : "N/A";

    // Header
    doc.setFontSize(18);
    doc.setTextColor(99, 102, 241);
    doc.text("IntentOS Governance Report", 14, 20);
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text(`Generated: ${format(now, "PPpp")}`, 14, 27);
    doc.text(`Report Period: ${dateRange}`, 14, 32);

    // Summary stats
    const total = entries.length;
    const approved = entries.filter(e => e.final_decision === "approved").length;
    const rejected = entries.filter(e => e.final_decision === "rejected").length;
    const escalated = entries.filter(e => e.final_decision === "escalated").length;
    const approvalRate = total > 0 ? Math.round((approved / total) * 100) : 0;
    const totalViolations = entries.reduce((s, e) => s + (e.policies_failed || 0), 0);

    doc.setFontSize(11);
    doc.setTextColor(30, 30, 30);
    doc.text("Summary", 14, 42);
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    doc.text(`Total Changes: ${total}  |  Approved: ${approved}  |  Rejected: ${rejected}  |  Escalated: ${escalated}  |  Approval Rate: ${approvalRate}%  |  Policy Violations: ${totalViolations}`, 14, 48);

    // Table
    const tableData = entries.map(e => [
      e.change_requests?.title || "—",
      (e.intent_summary || "—").slice(0, 60),
      String(e.policies_evaluated || 0),
      `${e.policies_passed || 0} / ${e.policies_failed || 0}`,
      e.final_decision,
      e.execution_status,
      format(new Date(e.created_at), "MMM d, HH:mm"),
    ]);

    autoTable(doc, {
      startY: 54,
      head: [["Change Request", "Intent", "Evaluated", "Pass/Fail", "Decision", "Execution", "Date"]],
      body: tableData,
      styles: { fontSize: 7, cellPadding: 2 },
      headStyles: { fillColor: [99, 102, 241], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 245, 250] },
    });

    doc.save(`intentos-governance-report-${format(now, "yyyy-MM-dd")}.pdf`);
    await logAuditEvent({ action: "report_exported", resourceType: "report", details: { format: "pdf", entries: entries.length, dateRange } });
    toast({ title: "PDF Exported", description: "Compliance report downloaded." });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Reasoning Ledger</h1>
          <p className="text-sm text-muted-foreground">Complete audit trail of all decisions</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportPDF} className="gap-2">
            <FileText className="h-4 w-4" /> Export PDF
          </Button>
          <Button variant="outline" onClick={exportJSON} className="gap-2">
            <Download className="h-4 w-4" /> Export JSON
          </Button>
        </div>
      </div>

      <ContextualTip tipId="ledger_soc2" message="Tip: Export this data for your SOC2 audit evidence. Use the PDF export for formatted reports." />

      <TablePagination
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by intent, decision..."
        page={page}
        totalPages={totalPages}
        totalFiltered={totalFiltered}
        totalItems={entries.length}
        onPageChange={setPage}
      />

      <Card className="bg-card border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border">
              <TableHead className="w-8"></TableHead>
              <TableHead>Change Request</TableHead>
              <TableHead>Intent Summary</TableHead>
              <TableHead>Evaluated</TableHead>
              <TableHead>Pass/Fail</TableHead>
              <TableHead>Decision</TableHead>
              <TableHead>Verified</TableHead>
              <TableHead>Execution</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i} className="border-border">
                  {Array.from({ length: 9 }).map((_, j) => (
                    <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : entries.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">No ledger entries yet</TableCell></TableRow>
            ) : (
              paged.map((entry) => {
                const isOpen = expandedId === entry.id;
                return (
                  <Collapsible key={entry.id} open={isOpen} onOpenChange={() => setExpandedId(isOpen ? null : entry.id)} asChild>
                    <>
                      <CollapsibleTrigger asChild>
                        <TableRow className="border-border cursor-pointer hover:bg-accent/50">
                          <TableCell>
                            {isOpen ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                          </TableCell>
                          <TableCell className="font-medium text-foreground">{entry.change_requests?.title || "—"}</TableCell>
                          <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">{entry.intent_summary || "—"}</TableCell>
                          <TableCell className="text-foreground">{entry.policies_evaluated || 0}</TableCell>
                          <TableCell>
                            <span className="text-success">{entry.policies_passed || 0}</span>
                            {" / "}
                            <span className="text-destructive">{entry.policies_failed || 0}</span>
                          </TableCell>
                          <TableCell><StatusBadge value={entry.final_decision} /></TableCell>
                          <TableCell>
                            <VerifiedIntentBadge
                              intentPayload={(entry as any).intent_payload}
                              intentHash={(entry as any).intent_hash}
                              intentSignature={(entry as any).intent_signature}
                              signingAgentId={(entry as any).signing_agent_id}
                              compact
                            />
                          </TableCell>
                          <TableCell><StatusBadge value={entry.execution_status} /></TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {format(new Date(entry.created_at), "MMM d, HH:mm")}
                          </TableCell>
                        </TableRow>
                      </CollapsibleTrigger>
                      <CollapsibleContent asChild>
                        <TableRow className="border-border bg-secondary/30">
                          <TableCell colSpan={9}>
                            <div className="p-4 space-y-4">
                              {/* Verified Intent Badge - Flight Data Recorder */}
                              {((entry as any).intent_hash || (entry as any).intent_payload) && (
                                <VerifiedIntentBadge
                                  intentPayload={(entry as any).intent_payload}
                                  intentHash={(entry as any).intent_hash}
                                  intentSignature={(entry as any).intent_signature}
                                  signingAgentId={(entry as any).signing_agent_id}
                                  agentName={entry.change_requests?.agent_name || undefined}
                                  timestamp={entry.created_at}
                                />
                              )}
                              {/* Proof of Intent Block */}
                              {((entry as any).context_window_hash || (entry as any).previous_block_hash) && (
                                <div className="rounded-md border border-border bg-background p-3 space-y-2">
                                  <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                                    <Link2 className="h-3.5 w-3.5 text-primary" />
                                    Proof of Intent Block
                                  </h4>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                    {(entry as any).context_window_hash && (
                                      <div>
                                        <span className="text-muted-foreground">Context Hash: </span>
                                        <code className="text-foreground font-mono bg-muted px-1 py-0.5 rounded">
                                          {(entry as any).context_window_hash.slice(0, 24)}…
                                        </code>
                                      </div>
                                    )}
                                    {(entry as any).previous_block_hash && (
                                      <div className="flex items-center gap-1">
                                        <ShieldCheck className="h-3 w-3 text-success" />
                                        <span className="text-muted-foreground">Prev Block: </span>
                                        <code className="text-foreground font-mono bg-muted px-1 py-0.5 rounded">
                                          {(entry as any).previous_block_hash.slice(0, 24)}…
                                        </code>
                                      </div>
                                    )}
                                    {!(entry as any).previous_block_hash && (
                                      <div className="flex items-center gap-1">
                                        <Badge variant="outline" className="text-xs">Genesis Block</Badge>
                                      </div>
                                    )}
                                  </div>
                                  {(entry as any).redaction_manifest && (entry as any).redaction_manifest.length > 0 && (
                                    <div className="flex items-center gap-2 text-xs">
                                      <AlertTriangle className="h-3 w-3 text-amber-400" />
                                      <span className="text-amber-400">
                                        PII redacted: {(entry as any).redaction_manifest.join(", ")}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                              <div>
                                <h4 className="text-sm font-medium text-foreground mb-1">Intent Summary</h4>
                                <p className="text-sm text-muted-foreground">{entry.intent_summary || "—"}</p>
                              </div>
                              <div>
                                <h4 className="text-sm font-medium text-foreground mb-1">Agent Plan</h4>
                                <p className="text-sm text-muted-foreground">{entry.agent_plan || "—"}</p>
                              </div>
                              <div>
                                <h4 className="text-sm font-medium text-foreground mb-1">Decision Reasoning</h4>
                                <p className="text-sm text-muted-foreground">{entry.decision_reasoning || "—"}</p>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      </CollapsibleContent>
                    </>
                  </Collapsible>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
