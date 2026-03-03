import { CheckCircle, Circle, Clock, FileSearch, Gavel, UserCheck, Rocket } from "lucide-react";
import { format } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

type ChangeRequest = Database["public"]["Tables"]["change_requests"]["Row"];

interface TimelineStep {
  label: string;
  timestamp: string | null;
  icon: React.ReactNode;
  actor?: string | null;
  active: boolean;
}

export function ActivityTimeline({ cr }: { cr: ChangeRequest }) {
  const steps: TimelineStep[] = [
    {
      label: "Created",
      timestamp: cr.created_at,
      icon: <Circle className="h-4 w-4" />,
      actor: cr.source === "agent" ? cr.agent_name : "Manual submission",
      active: true,
    },
    {
      label: "Evaluated",
      timestamp: cr.created_at, // evaluations happen at creation
      icon: <FileSearch className="h-4 w-4" />,
      active: true,
    },
    {
      label: "Decision",
      timestamp: cr.status !== "pending_review" ? cr.reviewed_at || cr.created_at : null,
      icon: <Gavel className="h-4 w-4" />,
      actor: cr.status === "auto_approved" ? "Auto-approved by system" : undefined,
      active: cr.status !== "pending_review",
    },
    {
      label: "Reviewed",
      timestamp: cr.reviewed_at,
      icon: <UserCheck className="h-4 w-4" />,
      actor: cr.reviewed_by ? `Reviewer ${cr.reviewed_by.slice(0, 8)}…` : undefined,
      active: !!cr.reviewed_at,
    },
    {
      label: "Executed",
      timestamp: cr.status === "approved" || cr.status === "auto_approved" ? cr.reviewed_at || cr.created_at : null,
      icon: <Rocket className="h-4 w-4" />,
      active: cr.status === "approved" || cr.status === "auto_approved",
    },
  ];

  return (
    <div className="space-y-0">
      {steps.map((step, i) => (
        <div key={i} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className={`rounded-full p-1 ${step.active ? "text-primary" : "text-muted-foreground/40"}`}>
              {step.active ? <CheckCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
            </div>
            {i < steps.length - 1 && (
              <div className={`w-px flex-1 min-h-[24px] ${step.active ? "bg-primary/40" : "bg-border"}`} />
            )}
          </div>
          <div className="pb-4">
            <p className={`text-sm font-medium ${step.active ? "text-foreground" : "text-muted-foreground/50"}`}>
              {step.label}
            </p>
            {step.timestamp && step.active && (
              <p className="text-xs text-muted-foreground">
                {format(new Date(step.timestamp), "MMM d, yyyy HH:mm")}
              </p>
            )}
            {step.actor && step.active && (
              <p className="text-xs text-muted-foreground">{step.actor}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
