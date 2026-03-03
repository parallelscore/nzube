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
  actorId,
}: AuditEventParams): Promise<void> {
  try {
    // Determine actor
    let finalActorType: AuditActorType = actorType || "user";
    let finalActorId = actorId || "system";

    if (!actorId) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        finalActorId = user.email || user.id;
        finalActorType = "user";
      } else {
        finalActorType = "system";
        finalActorId = "system";
      }
    }

    await supabase.from("audit_log").insert({
      actor_type: finalActorType,
      actor_id: finalActorId,
      action,
      resource_type: resourceType || null,
      resource_id: resourceId || null,
      details: details as any,
      previous_state: previousState as any,
      new_state: newState as any,
    } as any);
  } catch (e) {
    // Silently fail — audit logging should never break the app
    console.error("Audit log error:", e);
  }
}
