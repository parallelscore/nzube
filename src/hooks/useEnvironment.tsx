import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Environment {
  id: string;
  name: string;
  display_name: string | null;
  description: string | null;
  criticality: "critical" | "high" | "medium" | "low";
  color: string | null;
  icon: string | null;
  auto_approve_enabled: boolean;
  require_approval_from: string[] | null;
  governance_mode: "enforce" | "shadow";
  parent_environment_id: string | null;
  created_at: string;
}

interface EnvironmentContextType {
  environments: Environment[];
  selectedEnvironmentId: string | null; // null = "All Environments"
  selectedEnvironment: Environment | null;
  setSelectedEnvironmentId: (id: string | null) => void;
  loading: boolean;
  refetch: () => Promise<void>;
}

const EnvironmentContext = createContext<EnvironmentContextType | undefined>(undefined);

export function EnvironmentProvider({ children }: { children: ReactNode }) {
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [selectedEnvironmentId, setSelectedEnvironmentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchEnvironments = async () => {
    const { data } = await supabase
      .from("environments")
      .select("*")
      .order("created_at", { ascending: true });
    setEnvironments((data as Environment[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchEnvironments();
  }, []);

  const selectedEnvironment = selectedEnvironmentId
    ? environments.find((e) => e.id === selectedEnvironmentId) || null
    : null;

  return (
    <EnvironmentContext.Provider
      value={{
        environments,
        selectedEnvironmentId,
        selectedEnvironment,
        setSelectedEnvironmentId,
        loading,
        refetch: fetchEnvironments,
      }}
    >
      {children}
    </EnvironmentContext.Provider>
  );
}

export function useEnvironment() {
  const ctx = useContext(EnvironmentContext);
  if (!ctx) throw new Error("useEnvironment must be used within EnvironmentProvider");
  return ctx;
}
