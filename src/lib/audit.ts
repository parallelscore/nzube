import { supabase } from "@/integrations/supabase/client";

type AuditAction =
  | "policy_created" | "policy_updated" | "policy_deleted" | "policy_activated" | "policy_deactivated"
  | "change_request_submitted" | "change_request_auto_approved" | "change_request_approved" | "change_request_rejected" | "change_request_blocked"
  | "agent_registered" | "agent_suspended" | "agent_trust_changed" | "agent_key_regenerated"
  | "simulation_run" | "report_exported" | "user_login" | "user_logout";

type AuditActorType = "user" | "agent" | "system";

interface AuditEventParams {
  action: AuditAction;
  resourceType?: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  previousState?: Record<string, unknown> | null;
  newState?: Record<string, unknown> | null;
  actorType?: AuditActorType;
  actorId?: string;
}

export async function logAuditEvent({
  action,
  resourceType,
  resourceId,
  details = {},
  previousState = null,
  newState = null,
  actorType,
}: AuditEventParams): Promise<void> {
  try {
    await supabase.functions.invoke("log-audit", {
      body: {
        action,
        resourceType: resourceType || null,
        resourceId: resourceId || null,
        details,
        previousState,
        newState,
        actorType: actorType || "user",
      },
    });
  } catch (e) {
    // Silently fail — audit logging should never break the app
    console.error("Audit log error:", e);
  }
}
