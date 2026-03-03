import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface SetupStatus {
  id: string;
  user_id: string;
  org_id: string;
  onboarding_completed: boolean;
  steps_completed: Record<string, boolean>;
  dismissed_tips: string[];
  setup_progress_dismissed: boolean;
}

export function useSetupStatus() {
  const { user } = useAuth();
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    const { data } = await supabase
      .from("setup_status")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (data) {
      setStatus({
        ...data,
        steps_completed: (data.steps_completed as Record<string, boolean>) || {},
        dismissed_tips: (data.dismissed_tips as string[]) || [],
      });
    } else {
      // Create initial record
      const { data: created } = await supabase
        .from("setup_status")
        .insert({ user_id: user.id })
        .select()
        .single();
      if (created) {
        setStatus({
          ...created,
          steps_completed: (created.steps_completed as Record<string, boolean>) || {},
          dismissed_tips: (created.dismissed_tips as string[]) || [],
        });
      }
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetch(); }, [fetch]);

  const completeStep = useCallback(async (step: string) => {
    if (!status) return;
    const updated = { ...status.steps_completed, [step]: true };
    await supabase.from("setup_status").update({ steps_completed: updated }).eq("id", status.id);
    setStatus(prev => prev ? { ...prev, steps_completed: updated } : prev);
  }, [status]);

  const completeOnboarding = useCallback(async () => {
    if (!status) return;
    await supabase.from("setup_status").update({ onboarding_completed: true }).eq("id", status.id);
    setStatus(prev => prev ? { ...prev, onboarding_completed: true } : prev);
  }, [status]);

  const dismissTip = useCallback(async (tipId: string) => {
    if (!status) return;
    const updated = [...status.dismissed_tips, tipId];
    await supabase.from("setup_status").update({ dismissed_tips: updated }).eq("id", status.id);
    setStatus(prev => prev ? { ...prev, dismissed_tips: updated } : prev);
  }, [status]);

  const dismissProgress = useCallback(async () => {
    if (!status) return;
    await supabase.from("setup_status").update({ setup_progress_dismissed: true }).eq("id", status.id);
    setStatus(prev => prev ? { ...prev, setup_progress_dismissed: true } : prev);
  }, [status]);

  return { status, loading, completeStep, completeOnboarding, dismissTip, dismissProgress, refetch: fetch };
}
