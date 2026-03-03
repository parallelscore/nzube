import { ReactNode, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useSetupStatus } from "@/hooks/useSetupStatus";
import { Badge } from "@/components/ui/badge";
import { EnvironmentSwitcher } from "@/components/EnvironmentSwitcher";
import { NotificationBell } from "@/components/NotificationBell";

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, role } = useAuth();
  const { status, loading: setupLoading } = useSetupStatus();
  const navigate = useNavigate();
  const location = useLocation();

  // First-run detection: redirect to /setup if onboarding not completed
  useEffect(() => {
    if (!setupLoading && status && !status.onboarding_completed && location.pathname !== "/setup") {
      navigate("/setup", { replace: true });
    }
  }, [setupLoading, status, location.pathname, navigate]);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center justify-between border-b border-border px-3 sm:px-4 bg-card/50 backdrop-blur-sm shrink-0">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="text-muted-foreground" />
            </div>
            <div className="flex items-center gap-2 sm:gap-3 overflow-hidden">
              <NotificationBell />
              <EnvironmentSwitcher />
              {role && (
                <Badge variant={role === "admin" ? "default" : "secondary"} className="text-xs hidden sm:inline-flex">
                  {role}
                </Badge>
              )}
              {user && (
                <span className="text-sm text-muted-foreground truncate max-w-[120px] sm:max-w-none hidden sm:inline">{user.email}</span>
              )}
            </div>
          </header>
          <main className="flex-1 overflow-auto p-3 sm:p-6">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
