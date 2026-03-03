import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useEnvironment } from "@/hooks/useEnvironment";
import type { Database } from "@/integrations/supabase/types";

export type ChangeRequest = Database["public"]["Tables"]["change_requests"]["Row"];
export type Policy = Database["public"]["Tables"]["policies"]["Row"];
export type Agent = Database["public"]["Tables"]["agents"]["Row"];
export type PolicyEvaluation = Database["public"]["Tables"]["policy_evaluations"]["Row"] & {
  policies?: { tier: string; name: string } | null;
};

export interface DashboardData {
  changeRequests: ChangeRequest[];
  filteredCRs: ChangeRequest[];
  policies: Policy[];
  evaluations: PolicyEvaluation[];
  agents: Agent[];
  loading: boolean;
}

export function useDashboardData(): DashboardData {
  const [changeRequests, setChangeRequests] = useState<ChangeRequest[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [evaluations, setEvaluations] = useState<PolicyEvaluation[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const { selectedEnvironmentId } = useEnvironment();

  useEffect(() => {
    const fetchData = async () => {
      const [crRes, polRes, evalRes, agentRes] = await Promise.all([
        supabase.from("change_requests").select("*").order("created_at", { ascending: false }),
        supabase.from("policies").select("*"),
        supabase.from("policy_evaluations").select("*, policies(tier, name)"),
        supabase.from("agents").select("*"),
      ]);
      setChangeRequests(crRes.data || []);
      setPolicies(polRes.data || []);
      setEvaluations((evalRes.data as PolicyEvaluation[]) || []);
      setAgents((agentRes.data as Agent[]) || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  const filteredCRs = selectedEnvironmentId
    ? changeRequests.filter((cr) => cr.environment_id === selectedEnvironmentId)
    : changeRequests;

  return { changeRequests, filteredCRs, policies, evaluations, agents, loading };
}
