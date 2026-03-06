import {
  LayoutDashboard,
  Shield,
  GitPullRequest,
  Bot,
  BookOpen,
  Beaker,
  BarChart3,
  Plug,
  FileCode2,
  ScrollText,
  LogOut,
  Server,
  Settings,
  GitMerge,
  Webhook,
  HelpCircle,
  LayoutTemplate,
  Eye,
  Package,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { SetupProgress } from "@/components/SetupProgress";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

const navItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Policy Registry", url: "/policies", icon: Shield },
  { title: "Recipe Library", url: "/recipes", icon: Package },
  { title: "Change Requests", url: "/changes", icon: GitPullRequest },
  { title: "Agent Registry", url: "/agents", icon: Bot },
  { title: "Reasoning Ledger", url: "/ledger", icon: BookOpen },
  { title: "Audit Log", url: "/audit", icon: ScrollText },
  { title: "Reports", url: "/reports", icon: BarChart3 },
  { title: "Shadow Digest", url: "/shadow-digest", icon: Eye },
  { title: "Simulate", url: "/simulate", icon: Beaker },
  { title: "Integrations", url: "/integrations", icon: Plug },
  { title: "API Docs", url: "/docs", icon: FileCode2 },
  { title: "Getting Started", url: "/getting-started", icon: HelpCircle },
];

const settingsItems = [
  { title: "Environments", url: "/environments", icon: Server },
  { title: "Templates", url: "/templates", icon: LayoutTemplate },
  { title: "Approval Chains", url: "/approval-chains", icon: GitMerge },
  { title: "Webhooks", url: "/webhooks", icon: Webhook },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const { signOut, user } = useAuth();

  return (
    <Sidebar collapsible="icon" className="border-r border-border">
      <div className="flex items-center gap-2 px-4 py-4 border-b border-border">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
          <Shield className="h-4 w-4 text-primary-foreground" />
        </div>
        {!collapsed && (
          <span className="text-lg font-bold tracking-tight text-foreground">
            Nzube
          </span>
        )}
      </div>

      <SidebarContent className="mt-2">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/dashboard"}
                      className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground hover:bg-accent"
                      activeClassName="bg-primary/10 text-primary font-medium"
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          {!collapsed && <SidebarGroupLabel className="text-xs text-muted-foreground px-3">Settings</SidebarGroupLabel>}
          <SidebarGroupContent>
            <SidebarMenu>
              {settingsItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground transition-colors hover:text-foreground hover:bg-accent"
                      activeClassName="bg-primary/10 text-primary font-medium"
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border p-3 space-y-2">
        <SetupProgress collapsed={collapsed} />
        {!collapsed && user && (
          <p className="text-xs text-muted-foreground truncate px-1">
            {user.email}
          </p>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={signOut}
          className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && "Sign out"}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
