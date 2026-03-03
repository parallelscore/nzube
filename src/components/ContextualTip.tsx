import { useState, useEffect } from "react";
import { Info, X } from "lucide-react";
import { useSetupStatus } from "@/hooks/useSetupStatus";

interface ContextualTipProps {
  tipId: string;
  message: string;
}

export function ContextualTip({ tipId, message }: ContextualTipProps) {
  const { status, dismissTip } = useSetupStatus();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (status && !status.dismissed_tips.includes(tipId)) {
      setVisible(true);
    }
  }, [status, tipId]);

  if (!visible) return null;

  return (
    <div className="flex items-start gap-2 p-3 rounded-lg bg-info/10 border border-info/20 text-sm">
      <Info className="h-4 w-4 text-info shrink-0 mt-0.5" />
      <p className="flex-1 text-foreground">{message}</p>
      <button
        onClick={() => { setVisible(false); dismissTip(tipId); }}
        className="text-muted-foreground hover:text-foreground shrink-0"
        title="Don't show again"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
