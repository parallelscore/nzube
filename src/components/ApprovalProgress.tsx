import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { StatusBadge } from "@/components/StatusBadge";
import { CheckCircle, Clock, XCircle, ChevronRight } from "lucide-react";
import { format } from "date-fns";

interface ApprovalStep {
  step: number;
  type: string;
  team_id?: string;
  email?: string;
  required: boolean;
}

interface ApprovalDecision {
  id: string;
  step_number: number;
  approver_id: string | null;
  decision: string;
  notes: string | null;
  decided_at: string;
}

interface ApprovalProgressProps {
  changeRequestId: string;
  approvalChainId: string | null;
  currentStep: number | null;
  approvalStatus: any;
}

const STEP_TYPE_LABELS: Record<string, string> = {
  team_lead: "Team Lead Approval",
  security_reviewer: "Security Review",
  any_admin: "Admin Approval",
  specific_user: "User Approval",
};

export function ApprovalProgress({ changeRequestId, approvalChainId, currentStep, approvalStatus }: ApprovalProgressProps) {
  const [chain, setChain] = useState<any>(null);
  const [decisions, setDecisions] = useState<ApprovalDecision[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    if (!approvalChainId) return;
    const fetchChain = async () => {
      const [chainRes, decRes] = await Promise.all([
        supabase.from("approval_chains").select("*").eq("id", approvalChainId).single(),
        supabase.from("approval_decisions").select("*").eq("change_request_id", changeRequestId).order("step_number"),
      ]);
      if (chainRes.data) setChain({ ...chainRes.data, steps: (chainRes.data.steps as unknown as ApprovalStep[]) || [] });
      setDecisions(decRes.data || []);
    };
    fetchChain();
  }, [approvalChainId, changeRequestId]);

  if (!chain || !approvalChainId) return null;

  const steps: ApprovalStep[] = chain.steps;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-medium text-muted-foreground">Approval Progress</h3>
        <span className="text-xs text-muted-foreground">— {chain.name}</span>
        <span className="text-xs px-2 py-0.5 rounded bg-secondary text-muted-foreground">
          {chain.require_all_steps ? "All steps required" : "Any step sufficient"}
        </span>
      </div>

      <div className="space-y-0">
        {steps.map((step, idx) => {
          const decision = decisions.find((d) => d.step_number === step.step);
          const isCurrent = currentStep === step.step;
          const isPast = decision != null;
          const isApproved = decision?.decision === "approved";
          const isRejected = decision?.decision === "rejected";

          return (
            <div key={idx} className="flex items-start gap-3">
              {/* Connector line + icon */}
              <div className="flex flex-col items-center">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  isApproved ? "bg-success/20 text-success" :
                  isRejected ? "bg-destructive/20 text-destructive" :
                  isCurrent ? "bg-primary/20 text-primary ring-2 ring-primary/30" :
                  "bg-secondary text-muted-foreground"
                }`}>
                  {isApproved ? <CheckCircle className="h-4 w-4" /> :
                   isRejected ? <XCircle className="h-4 w-4" /> :
                   isCurrent ? <Clock className="h-4 w-4" /> :
                   <span className="text-xs font-mono">{step.step}</span>}
                </div>
                {idx < steps.length - 1 && (
                  <div className={`w-0.5 h-8 ${isPast ? "bg-success/40" : "bg-border"}`} />
                )}
              </div>

              {/* Step content */}
              <div className="flex-1 pb-4">
                <div className="flex items-center gap-2">
                  <p className={`text-sm font-medium ${isCurrent ? "text-primary" : "text-foreground"}`}>
                    Step {step.step}: {STEP_TYPE_LABELS[step.type] || step.type}
                  </p>
                  {step.required && <span className="text-[10px] px-1.5 py-0.5 rounded bg-destructive/10 text-destructive">Required</span>}
                </div>

                {decision && (
                  <div className="mt-1 text-xs text-muted-foreground">
                    <span className={isApproved ? "text-success" : "text-destructive"}>{decision.decision}</span>
                    {" · "}{format(new Date(decision.decided_at), "MMM d, HH:mm")}
                    {decision.notes && <span className="ml-1 italic">— {decision.notes}</span>}
                  </div>
                )}

                {isCurrent && !decision && (
                  <p className="mt-1 text-xs text-primary animate-pulse">Awaiting approval...</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
