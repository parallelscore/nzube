import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { EnvironmentSwitcher } from "@/components/EnvironmentSwitcher";

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, role } = useAuth();

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center justify-between border-b border-border px-4 bg-card/50 backdrop-blur-sm shrink-0">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="text-muted-foreground" />
            </div>
            <div className="flex items-center gap-3">
              <EnvironmentSwitcher />
              {role && (
                <Badge variant={role === "admin" ? "default" : "secondary"} className="text-xs">
                  {role}
                </Badge>
              )}
              {user && (
                <span className="text-sm text-muted-foreground">{user.email}</span>
              )}
            </div>
          </header>
          <main className="flex-1 overflow-auto p-6">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
