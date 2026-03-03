import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Bell } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDistanceToNow } from "date-fns";

interface Notification {
  id: string;
  title: string;
  status: string;
  risk_level: string;
  created_at: string;
}

export function NotificationBell() {
  const [pending, setPending] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const fetchPending = async () => {
    const { data } = await supabase
      .from("change_requests")
      .select("id, title, status, risk_level, created_at")
      .eq("status", "pending_review")
      .order("created_at", { ascending: false })
      .limit(10);
    setPending(data || []);
  };

  useEffect(() => {
    fetchPending();

    // Realtime subscription for instant updates
    const channel = supabase
      .channel("notification-bell")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "change_requests" },
        () => fetchPending()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const count = pending.length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-8 w-8">
          <Bell className="h-4 w-4 text-muted-foreground" />
          {count > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="p-3 border-b border-border">
          <p className="text-sm font-medium text-foreground">Pending Reviews</p>
        </div>
        {pending.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            No pending reviews 🎉
          </div>
        ) : (
          <div className="max-h-64 overflow-auto">
            {pending.map((n) => (
              <button
                key={n.id}
                className="w-full text-left px-3 py-2.5 hover:bg-accent/50 border-b border-border last:border-0 transition-colors"
                onClick={() => {
                  setOpen(false);
                  navigate("/changes?status=pending_review");
                }}
              >
                <p className="text-sm font-medium text-foreground truncate">{n.title}</p>
                <div className="flex items-center gap-2 mt-1">
                  <StatusBadge value={n.risk_level} />
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
        {pending.length > 0 && (
          <div className="p-2 border-t border-border">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-xs"
              onClick={() => {
                setOpen(false);
                navigate("/changes?status=pending_review");
              }}
            >
              View all pending reviews
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
