import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/StatusBadge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Download, ChevronDown, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";

type LedgerEntry = Database["public"]["Tables"]["reasoning_ledger"]["Row"] & {
  change_requests?: { title: string } | null;
};

export default function Ledger() {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from("reasoning_ledger")
        .select("*, change_requests(title)")
        .order("created_at", { ascending: false });
      setEntries((data as LedgerEntry[]) || []);
      setLoading(false);
    };
    fetch();
  }, []);

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reasoning-ledger-${format(new Date(), "yyyy-MM-dd")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Exported", description: "Ledger exported as JSON" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Reasoning Ledger</h1>
          <p className="text-sm text-muted-foreground">Complete audit trail of all decisions</p>
        </div>
        <Button variant="outline" onClick={exportJSON} className="gap-2">
          <Download className="h-4 w-4" /> Export JSON
        </Button>
      </div>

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
              <TableHead>Execution</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Loading...</TableCell></TableRow>
            ) : entries.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No ledger entries yet</TableCell></TableRow>
            ) : (
              entries.map((entry) => {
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
                          <TableCell><StatusBadge value={entry.execution_status} /></TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {format(new Date(entry.created_at), "MMM d, HH:mm")}
                          </TableCell>
                        </TableRow>
                      </CollapsibleTrigger>
                      <CollapsibleContent asChild>
                        <TableRow className="border-border bg-secondary/30">
                          <TableCell colSpan={8}>
                            <div className="p-4 space-y-4">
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
