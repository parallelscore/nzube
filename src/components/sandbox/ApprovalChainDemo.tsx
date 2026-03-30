import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, RotateCcw, CheckCircle, XCircle, Users, Clock, FileText, Hash, Loader2, ChevronRight } from "lucide-react";

interface ApprovalStep {
  stepNumber: number;
  team: string;
  role: string;
  approver: string;
  status: "pending" | "approved" | "rejected" | "waiting";
}

interface LedgerBlock {
  intentHash: string;
  previousBlockHash: string;
  intentSummary: string;
  agentPlan: string;
  policiesEvaluated: number;
  policiesPassed: number;
  policiesFailed: number;
  decisionReasoning: string;
  finalDecision: string;
  approvalChain: string;
  timestamp: string;
}

const INITIAL_STEPS: ApprovalStep[] = [
  { stepNumber: 1, team: "Platform Engineering", role: "Lead", approver: "Sarah Chen", status: "waiting" },
  { stepNumber: 2, team: "Security", role: "Admin", approver: "Marcus Johnson", status: "waiting" },
  { stepNumber: 3, team: "FinOps", role: "Lead", approver: "Priya Sharma", status: "waiting" },
];

const CHANGE_REQUEST = {
  title: "Provision Production RDS Cluster",
  agent: "deploy-bot-prod",
  resourceType: "rds_instance",
  riskLevel: "high",
  environment: "Production",
  estimatedCost: "$332/mo",
};

export function ApprovalChainDemo() {
  const [phase, setPhase] = useState<"intro" | "reviewing" | "complete">("intro");
  const [steps, setSteps] = useState<ApprovalStep[]>(INITIAL_STEPS);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [ledger, setLedger] = useState<LedgerBlock | null>(null);
  const [animating, setAnimating] = useState(false);

  const simulateStep = useCallback(async (action: "approve" | "reject") => {
    setAnimating(true);
    await new Promise(r => setTimeout(r, 800));

    setSteps(prev => prev.map((s, i) => {
      if (i === currentStepIdx) return { ...s, status: action === "approve" ? "approved" : "rejected" };
      if (i === currentStepIdx + 1 && action === "approve") return { ...s, status: "pending" };
      return s;
    }));

    if (action === "reject" || currentStepIdx >= steps.length - 1) {
      await new Promise(r => setTimeout(r, 500));
      const finalDecision = action === "reject" ? "rejected" : "approved";
      setLedger({
        intentHash: "sha256:e3b0c44298fc1c14..." + Math.random().toString(36).slice(2, 8),
        previousBlockHash: "sha256:ba7816bf8f01cfea..." + Math.random().toString(36).slice(2, 8),
        intentSummary: "Provision db.r5.xlarge RDS cluster in us-east-1 with multi-AZ, encryption, and automated backups",
        agentPlan: "1) Create parameter group 2) Launch primary instance 3) Enable multi-AZ 4) Configure backup window",
        policiesEvaluated: 6,
        policiesPassed: 5,
        policiesFailed: 1,
        decisionReasoning: `High-risk change in production environment. ${finalDecision === "approved" ? "All three approval teams signed off." : `Rejected at step ${currentStepIdx + 1} by ${steps[currentStepIdx].team}.`} Budget impact within FinOps threshold.`,
        finalDecision,
        approvalChain: "Production Critical → Platform Eng → Security → FinOps",
        timestamp: new Date().toISOString(),
      });
      setPhase("complete");
    } else {
      setCurrentStepIdx(prev => prev + 1);
    }
    setAnimating(false);
  }, [currentStepIdx, steps]);

  const start = () => {
    setPhase("reviewing");
    setSteps(prev => prev.map((s, i) => i === 0 ? { ...s, status: "pending" } : s));
  };

  const reset = () => {
    setPhase("intro");
    setSteps(INITIAL_STEPS);
    setCurrentStepIdx(0);
    setLedger(null);
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        A high-risk production database change triggers a 3-step approval chain.
        Step through each approval to see how Nzube creates a cryptographic Reasoning Ledger block at the end.
      </p>

      {/* Change request card */}
      <Card className="bg-card border-border">
        <CardContent className="pt-5">
          <div className="flex items-center gap-3 flex-wrap mb-3">
            <p className="text-sm font-semibold text-foreground">{CHANGE_REQUEST.title}</p>
            <Badge variant="outline" className="text-[10px] border-red-500/30 text-red-400 bg-red-500/10">
              {CHANGE_REQUEST.riskLevel} risk
            </Badge>
            <Badge variant="outline" className="text-[10px]">{CHANGE_REQUEST.environment}</Badge>
          </div>
          <div className="flex gap-4 text-xs text-muted-foreground">
            <span>Agent: <code className="text-foreground">{CHANGE_REQUEST.agent}</code></span>
            <span>Resource: {CHANGE_REQUEST.resourceType}</span>
            <span>Est. Cost: {CHANGE_REQUEST.estimatedCost}</span>
          </div>
        </CardContent>
      </Card>

      {/* Approval chain steps */}
      <div className="space-y-3">
        {steps.map((step, i) => {
          const isCurrent = phase === "reviewing" && i === currentStepIdx;
          return (
            <Card key={i} className={`border-2 transition-all ${
              step.status === "approved" ? "border-emerald-500/30 bg-emerald-500/5" :
              step.status === "rejected" ? "border-red-500/30 bg-red-500/5" :
              isCurrent ? "border-primary bg-primary/5" :
              "border-border"
            }`}>
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                      step.status === "approved" ? "bg-emerald-500/20 text-emerald-400" :
                      step.status === "rejected" ? "bg-red-500/20 text-red-400" :
                      isCurrent ? "bg-primary/20 text-primary" :
                      "bg-secondary text-muted-foreground"
                    }`}>
                      {step.status === "approved" ? <CheckCircle className="h-4 w-4" /> :
                       step.status === "rejected" ? <XCircle className="h-4 w-4" /> :
                       step.stepNumber}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{step.team}</p>
                      <p className="text-xs text-muted-foreground">
                        <Users className="h-3 w-3 inline mr-1" />{step.approver} ({step.role})
                      </p>
                    </div>
                  </div>

                  {isCurrent && !animating && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => simulateStep("reject")} className="text-xs h-8 text-red-400 border-red-500/30 hover:bg-red-500/10">
                        Reject
                      </Button>
                      <Button size="sm" onClick={() => simulateStep("approve")} className="text-xs h-8">
                        Approve
                      </Button>
                    </div>
                  )}

                  {isCurrent && animating && (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  )}

                  {step.status === "approved" && (
                    <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-xs">Approved</Badge>
                  )}
                  {step.status === "rejected" && (
                    <Badge className="bg-red-500/10 text-red-400 border-red-500/30 text-xs">Rejected</Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Start / reset buttons */}
      {phase === "intro" && (
        <Button onClick={start} className="gap-2">
          <Play className="h-4 w-4" /> Begin Approval Flow
        </Button>
      )}

      {/* Reasoning Ledger block */}
      {phase === "complete" && ledger && (
        <div className="space-y-4 animate-in fade-in duration-500">
          <Card className="bg-card border-primary/30 border-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-foreground flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Reasoning Ledger Block — Proof of Intent
              </CardTitle>
              <p className="text-[10px] text-muted-foreground">
                This immutable record chains to the previous block via SHA-256 hashes, creating a tamper-evident audit trail.
              </p>
            </CardHeader>
            <CardContent>
              <div className="bg-secondary/50 rounded-lg p-4 font-mono text-xs space-y-2 border border-border">
                <div className="flex gap-2">
                  <Hash className="h-3 w-3 text-primary shrink-0 mt-0.5" />
                  <span className="text-muted-foreground">intent_hash:</span>
                  <span className="text-foreground break-all">{ledger.intentHash}</span>
                </div>
                <div className="flex gap-2">
                  <Hash className="h-3 w-3 text-muted-foreground shrink-0 mt-0.5" />
                  <span className="text-muted-foreground">prev_block:</span>
                  <span className="text-foreground break-all">{ledger.previousBlockHash}</span>
                </div>
                <div className="border-t border-border my-2" />
                <div><span className="text-muted-foreground">intent:</span> <span className="text-foreground">"{ledger.intentSummary}"</span></div>
                <div><span className="text-muted-foreground">agent_plan:</span> <span className="text-foreground">"{ledger.agentPlan}"</span></div>
                <div><span className="text-muted-foreground">policies:</span> <span className="text-foreground">{ledger.policiesEvaluated} evaluated, {ledger.policiesPassed} passed, {ledger.policiesFailed} failed</span></div>
                <div><span className="text-muted-foreground">chain:</span> <span className="text-foreground">{ledger.approvalChain}</span></div>
                <div><span className="text-muted-foreground">reasoning:</span> <span className="text-foreground">"{ledger.decisionReasoning}"</span></div>
                <div className="border-t border-border my-2" />
                <div className="flex gap-2 items-center">
                  <span className="text-muted-foreground">decision:</span>
                  <Badge className={`text-[10px] border ${ledger.finalDecision === "approved" ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10" : "border-red-500/30 text-red-400 bg-red-500/10"}`}>
                    {ledger.finalDecision.toUpperCase()}
                  </Badge>
                </div>
                <div><span className="text-muted-foreground">timestamp:</span> <span className="text-foreground">{ledger.timestamp}</span></div>
                <div><span className="text-muted-foreground">signature:</span> <span className="text-foreground">HMAC-SHA256(agent_key, intent_payload)</span></div>
              </div>
            </CardContent>
          </Card>

          <Button onClick={reset} variant="outline" className="gap-2">
            <RotateCcw className="h-4 w-4" /> Reset
          </Button>
        </div>
      )}
    </div>
  );
}
