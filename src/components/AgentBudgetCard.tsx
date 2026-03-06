import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Wallet, TrendingUp, AlertTriangle, DollarSign } from "lucide-react";
import { formatCents } from "@/lib/cost-estimator";

interface AgentBudgetCardProps {
  agentId: string;
  agentName: string;
  dailyBudgetCents: number;
  budgetUsedTodayCents: number;
  budgetResetAt: string;
  isAdmin: boolean;
  onRefresh: () => void;
}

export function AgentBudgetCard({
  agentId,
  agentName,
  dailyBudgetCents,
  budgetUsedTodayCents,
  isAdmin,
  onRefresh,
}: AgentBudgetCardProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [newBudget, setNewBudget] = useState(String(dailyBudgetCents / 100));
  const [requestAmount, setRequestAmount] = useState("");
  const [requestReason, setRequestReason] = useState("");
  const { toast } = useToast();

  const usagePercent = dailyBudgetCents > 0
    ? Math.min(100, Math.round((budgetUsedTodayCents / dailyBudgetCents) * 100))
    : 0;
  const isOverBudget = budgetUsedTodayCents > dailyBudgetCents && dailyBudgetCents > 0;
  const isNearLimit = usagePercent >= 80 && !isOverBudget;

  const handleSetBudget = async () => {
    const cents = Math.round(parseFloat(newBudget) * 100);
    if (isNaN(cents) || cents < 0) return;
    await supabase.from("agents").update({ daily_budget_cents: cents } as any).eq("id", agentId);
    toast({ title: "Budget updated", description: `Daily budget set to ${formatCents(cents)}` });
    setEditOpen(false);
    onRefresh();
  };

  const handleRequestIncrease = async () => {
    const cents = Math.round(parseFloat(requestAmount) * 100);
    if (isNaN(cents) || cents <= 0 || !requestReason) return;
    await supabase.from("budget_requests" as any).insert({
      agent_id: agentId,
      requested_by: agentName,
      requested_amount_cents: cents,
      current_budget_cents: dailyBudgetCents,
      reason: requestReason,
    });
    toast({ title: "Budget increase requested" });
    setRequestOpen(false);
    setRequestAmount("");
    setRequestReason("");
  };

  return (
    <>
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
          <Wallet className="h-4 w-4" /> Capital Allocation
        </h3>
        <Card className={`border ${
          isOverBudget ? "border-destructive/30 bg-destructive/5" : isNearLimit ? "border-warning/30 bg-warning/5" : "border-border bg-secondary"
        }`}>
          <CardContent className="p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Daily Allowance</p>
                <p className="text-lg font-bold text-foreground font-mono">
                  {dailyBudgetCents > 0 ? formatCents(dailyBudgetCents) : "Unlimited"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Used Today</p>
                <p className={`text-lg font-bold font-mono ${
                  isOverBudget ? "text-destructive" : isNearLimit ? "text-warning" : "text-foreground"
                }`}>
                  {formatCents(budgetUsedTodayCents)}
                </p>
              </div>
            </div>

            {dailyBudgetCents > 0 && (
              <div className="space-y-1">
                <Progress
                  value={usagePercent}
                  className={`h-2 ${isOverBudget ? "[&>div]:bg-destructive" : isNearLimit ? "[&>div]:bg-warning" : ""}`}
                />
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>{usagePercent}% used</span>
                  <span>{formatCents(Math.max(0, dailyBudgetCents - budgetUsedTodayCents))} remaining</span>
                </div>
              </div>
            )}

            {isOverBudget && (
              <div className="flex items-center gap-2 text-xs text-destructive">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Over budget by {formatCents(budgetUsedTodayCents - dailyBudgetCents)}</span>
              </div>
            )}

            <div className="flex gap-2">
              {isAdmin && (
                <Button variant="outline" size="sm" className="text-xs flex-1" onClick={() => setEditOpen(true)}>
                  <DollarSign className="h-3 w-3 mr-1" /> Set Budget
                </Button>
              )}
              <Button variant="outline" size="sm" className="text-xs flex-1" onClick={() => setRequestOpen(true)}>
                <TrendingUp className="h-3 w-3 mr-1" /> Request Increase
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-sm bg-card border-border">
          <DialogHeader><DialogTitle>Set Daily Budget</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Daily Budget (USD)</Label>
              <Input
                type="number"
                step="0.01"
                value={newBudget}
                onChange={(e) => setNewBudget(e.target.value)}
                className="bg-secondary font-mono"
                placeholder="50.00"
              />
              <p className="text-xs text-muted-foreground">Set to 0 for unlimited</p>
            </div>
            <Button onClick={handleSetBudget} className="w-full">Save Budget</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent className="max-w-sm bg-card border-border">
          <DialogHeader><DialogTitle>Request Budget Increase</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Agent <span className="font-mono text-foreground">{agentName}</span> is requesting a temporary allocation increase.
            </p>
            <div className="space-y-1">
              <Label className="text-xs">Additional Amount (USD)</Label>
              <Input
                type="number"
                step="0.01"
                value={requestAmount}
                onChange={(e) => setRequestAmount(e.target.value)}
                className="bg-secondary font-mono"
                placeholder="200.00"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Reason</Label>
              <Textarea
                value={requestReason}
                onChange={(e) => setRequestReason(e.target.value)}
                className="bg-secondary text-sm"
                placeholder="Traffic spike requires additional compute capacity..."
              />
            </div>
            <Button onClick={handleRequestIncrease} className="w-full" disabled={!requestAmount || !requestReason}>
              Submit Request
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
