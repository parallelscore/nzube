import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useSetupStatus } from "@/hooks/useSetupStatus";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, Circle, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

interface CheckItem {
  key: string;
  label: string;
  check: () => Promise<boolean>;
}

export function SetupProgress({ collapsed }: { collapsed: boolean }) {
  const { status, dismissProgress } = useSetupStatus();
  const navigate = useNavigate();
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [loaded, setLoaded] = useState(false);

  const items: CheckItem[] = [
    { key: "policies", label: "Policies configured", check: async () => { const { count } = await supabase.from("policies").select("*", { count: "exact", head: true }).eq("status", "active"); return (count || 0) > 0; } },
    { key: "environments", label: "Environments set up", check: async () => { const { count } = await supabase.from("environments").select("*", { count: "exact", head: true }); return (count || 0) > 0; } },
    { key: "agent", label: "First agent registered", check: async () => { const { count } = await supabase.from("agents").select("*", { count: "exact", head: true }); return (count || 0) > 0; } },
    { key: "change_request", label: "First change request processed", check: async () => { const { count } = await supabase.from("change_requests").select("*", { count: "exact", head: true }); return (count || 0) > 0; } },
    { key: "report", label: "First compliance report generated", check: async () => { const { count } = await supabase.from("generated_reports").select("*", { count: "exact", head: true }); return (count || 0) > 0; } },
  ];

  useEffect(() => {
    const run = async () => {
      const result: Record<string, boolean> = {};
      for (const item of items) {
        result[item.key] = await item.check();
      }
      setChecks(result);
      setLoaded(true);
    };
    run();
  }, []);

  if (!status || !status.onboarding_completed || status.setup_progress_dismissed || !loaded) return null;

  const done = Object.values(checks).filter(Boolean).length;
  const total = items.length;
  if (done >= total) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="w-full px-3 py-2 rounded-md hover:bg-accent transition-colors text-left">
          <div className="flex items-center gap-2">
            <Progress value={(done / total) * 100} className="h-1.5 flex-1" />
            {!collapsed && <span className="text-xs text-muted-foreground whitespace-nowrap">{done}/{total}</span>}
          </div>
          {!collapsed && <p className="text-xs text-muted-foreground mt-1">Getting Started</p>}
        </button>
      </PopoverTrigger>
      <PopoverContent side="right" className="w-64 p-3">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-foreground">Getting Started: {done} of {total}</p>
          <Button variant="ghost" size="icon" className="h-5 w-5" onClick={dismissProgress}>
            <X className="h-3 w-3" />
          </Button>
        </div>
        <div className="space-y-2">
          {items.map(item => (
            <div key={item.key} className="flex items-center gap-2">
              {checks[item.key]
                ? <CheckCircle className="h-4 w-4 text-success shrink-0" />
                : <Circle className="h-4 w-4 text-muted-foreground shrink-0" />}
              <span className={`text-xs ${checks[item.key] ? "text-muted-foreground line-through" : "text-foreground"}`}>{item.label}</span>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
