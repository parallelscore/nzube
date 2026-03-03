import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { useTableControls } from "@/hooks/useTableControls";
import { TablePagination } from "@/components/TablePagination";
import { exportToCSV, exportToJSON } from "@/lib/export-utils";
import {
  Download, CalendarIcon, User, Bot, Settings, Plus, Edit,
  Trash2, CheckCircle, XCircle, ShieldAlert, ChevronDown, ChevronRight,
  Activity, TrendingUp, ScrollText,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { format, subDays, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { cn } from "@/lib/utils";

interface AuditEntry {
  id: string;
  timestamp: string;
  actor_type: "user" | "agent" | "system";
  actor_id: string;
  action: string;
  resource_type: string | null;
  resource_id: string | null;
  details: Record<string, unknown> | null;
  previous_state: Record<string, unknown> | null;
  new_state: Record<string, unknown> | null;
}

const ACTION_LABELS: Record<string, { label: string; color: string; icon: typeof Plus }> = {
  policy_created: { label: "Policy Created", color: "text-success", icon: Plus },
  policy_updated: { label: "Policy Updated", color: "text-primary", icon: Edit },
  policy_deleted: { label: "Policy Deleted", color: "text-destructive", icon: Trash2 },
  policy_activated: { label: "Policy Activated", color: "text-success", icon: CheckCircle },
  policy_deactivated: { label: "Policy Deactivated", color: "text-warning", icon: ShieldAlert },
  change_request_submitted: { label: "CR Submitted", color: "text-primary", icon: Plus },
  change_request_auto_approved: { label: "CR Auto-Approved", color: "text-success", icon: CheckCircle },
  change_request_approved: { label: "CR Approved", color: "text-success", icon: CheckCircle },
  change_request_rejected: { label: "CR Rejected", color: "text-destructive", icon: XCircle },
  change_request_blocked: { label: "CR Blocked", color: "text-destructive", icon: ShieldAlert },
  agent_registered: { label: "Agent Registered", color: "text-success", icon: Plus },
  agent_suspended: { label: "Agent Suspended", color: "text-destructive", icon: ShieldAlert },
  agent_trust_changed: { label: "Trust Level Changed", color: "text-warning", icon: Edit },
  agent_key_regenerated: { label: "Key Regenerated", color: "text-warning", icon: Settings },
  simulation_run: { label: "Simulation Run", color: "text-primary", icon: Activity },
  report_exported: { label: "Report Exported", color: "text-primary", icon: Download },
  user_login: { label: "User Login", color: "text-success", icon: User },
  user_logout: { label: "User Logout", color: "text-muted-foreground", icon: User },
};

const ACTOR_ICON = { user: User, agent: Bot, system: Settings };

function generateSummary(entry: AuditEntry): string {
  const details = entry.details || {};
  const action = ACTION_LABELS[entry.action]?.label || entry.action;

  if (details.summary && typeof details.summary === "string") return details.summary;

  const resource = entry.resource_type
    ? `${entry.resource_type}${entry.resource_id ? ` (${entry.resource_id.slice(0, 8)}...)` : ""}`
    : "";

  if (entry.previous_state && entry.new_state) {
    const changes = Object.keys(entry.new_state).filter(
      (k) => JSON.stringify((entry.previous_state as any)[k]) !== JSON.stringify((entry.new_state as any)[k])
    );
    if (changes.length > 0) {
      return `${action} — changed ${changes.join(", ")} on ${resource}`;
    }
  }

  if (details.name) return `${action}: "${details.name}"`;
  if (details.title) return `${action}: "${details.title}"`;

  return `${action}${resource ? ` on ${resource}` : ""}`;
}

function DiffView({ prev, next }: { prev: Record<string, unknown>; next: Record<string, unknown> }) {
  const allKeys = [...new Set([...Object.keys(prev), ...Object.keys(next)])];
  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2">Previous State</p>
        <div className="space-y-1">
          {allKeys.map((key) => {
            const changed = JSON.stringify(prev[key]) !== JSON.stringify(next[key]);
            return (
              <div key={key} className={cn("text-xs font-mono p-1 rounded", changed ? "bg-destructive/10" : "")}>
                <span className="text-muted-foreground">{key}:</span>{" "}
                <span className="text-foreground">{JSON.stringify(prev[key]) ?? "—"}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2">New State</p>
        <div className="space-y-1">
          {allKeys.map((key) => {
            const changed = JSON.stringify(prev[key]) !== JSON.stringify(next[key]);
            return (
              <div key={key} className={cn("text-xs font-mono p-1 rounded", changed ? "bg-success/10" : "")}>
                <span className="text-muted-foreground">{key}:</span>{" "}
                <span className="text-foreground">{JSON.stringify(next[key]) ?? "—"}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function AuditLog() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState<Date>(subDays(new Date(), 7));
  const [dateTo, setDateTo] = useState<Date>(new Date());
  const [filterActor, setFilterActor] = useState("all");
  const [filterAction, setFilterAction] = useState("all");
  const [filterResource, setFilterResource] = useState("all");
  const { toast } = useToast();

  useEffect(() => {
    const fetchEntries = async () => {
      const { data } = await supabase
        .from("audit_log")
        .select("*")
        .gte("timestamp", startOfDay(dateFrom).toISOString())
        .lte("timestamp", endOfDay(dateTo).toISOString())
        .order("timestamp", { ascending: false })
        .limit(500);
      setEntries((data as AuditEntry[]) || []);
      setLoading(false);
    };
    fetchEntries();
  }, [dateFrom, dateTo]);

  const actors = useMemo(() => [...new Set(entries.map((e) => e.actor_id))], [entries]);
  const actions = useMemo(() => [...new Set(entries.map((e) => e.action))], [entries]);
  const resourceTypes = useMemo(() => [...new Set(entries.map((e) => e.resource_type).filter(Boolean))], [entries]);

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      const matchActor = filterActor === "all" || e.actor_id === filterActor;
      const matchAction = filterAction === "all" || e.action === filterAction;
      const matchResource = filterResource === "all" || e.resource_type === filterResource;
      return matchActor && matchAction && matchResource;
    });
  }, [entries, filterActor, filterAction, filterResource]);

  const { search, setSearch, page, setPage, totalPages, totalFiltered, paged } = useTableControls({
    data: filtered,
    searchFields: ["actor_id", "action", "resource_type"] as (keyof AuditEntry)[],
    pageSize: 25,
  });

  // Stats
  const mostActiveActor = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach((e) => { counts[e.actor_id] = (counts[e.actor_id] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";
  }, [filtered]);

  const mostCommonAction = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach((e) => { counts[e.action] = (counts[e.action] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
    return ACTION_LABELS[top || ""]?.label || top || "—";
  }, [filtered]);

  const handleExport = (type: "json" | "csv") => {
    if (type === "json") {
      exportToJSON(filtered, "audit-log");
    } else {
      exportToCSV(
        filtered.map((e) => ({ timestamp: e.timestamp, actor: e.actor_id, actor_type: e.actor_type, action: e.action, resource_type: e.resource_type, resource_id: e.resource_id })),
        "audit-log"
      );
    }
    toast({ title: "Exported", description: `${filtered.length} audit entries exported.` });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Audit Log</h1>
          <p className="text-sm text-muted-foreground">Immutable record of all system activity</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => handleExport("csv")} className="gap-1.5">
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("json")} className="gap-1.5">
            <Download className="h-4 w-4" /> JSON
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Events in Period</p>
            <p className="text-2xl font-bold text-foreground">{filtered.length}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Most Active Actor</p>
            <p className="text-sm font-bold text-foreground truncate">{mostActiveActor}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Most Common Action</p>
            <p className="text-sm font-bold text-foreground">{mostCommonAction}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Unique Actors</p>
            <p className="text-2xl font-bold text-foreground">{actors.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="gap-2 bg-secondary">
              <CalendarIcon className="h-4 w-4" />
              {format(dateFrom, "MMM d")} – {format(dateTo, "MMM d, yyyy")}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={{ from: dateFrom, to: dateTo }}
              onSelect={(range) => {
                if (range?.from) setDateFrom(range.from);
                if (range?.to) setDateTo(range.to);
              }}
              className={cn("p-3 pointer-events-auto")}
            />
          </PopoverContent>
        </Popover>

        <Select value={filterActor} onValueChange={setFilterActor}>
          <SelectTrigger className="w-48 bg-secondary"><SelectValue placeholder="Actor" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actors</SelectItem>
            {actors.map((a) => (
              <SelectItem key={a} value={a}>{a}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterAction} onValueChange={setFilterAction}>
          <SelectTrigger className="w-48 bg-secondary"><SelectValue placeholder="Action" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            {actions.map((a) => (
              <SelectItem key={a} value={a}>{ACTION_LABELS[a]?.label || a}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterResource} onValueChange={setFilterResource}>
          <SelectTrigger className="w-40 bg-secondary"><SelectValue placeholder="Resource" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Resources</SelectItem>
            {resourceTypes.map((r) => (
              <SelectItem key={r!} value={r!}>{r}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <TablePagination
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by actor, action, resource..."
        page={page}
        totalPages={totalPages}
        totalFiltered={totalFiltered}
        totalItems={filtered.length}
        onPageChange={setPage}
      />

      {/* Table */}
      <Card className="bg-card border-border">
        <Table>
          <TableHeader>
            <TableRow className="border-border">
              <TableHead className="w-8"></TableHead>
              <TableHead>Timestamp</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Resource</TableHead>
              <TableHead>Summary</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i} className="border-border">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : !loading && entries.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="p-0">
                <EmptyState
                  icon={ScrollText}
                  title="No audit entries yet"
                  description="System activity like policy changes, agent registrations, and change request decisions will appear here."
                />
              </TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No entries match your filters</TableCell></TableRow>
            ) : (
              paged.map((entry) => {
                const meta = ACTION_LABELS[entry.action] || { label: entry.action, color: "text-muted-foreground", icon: Activity };
                const ActorIcon = ACTOR_ICON[entry.actor_type] || User;
                const ActionIcon = meta.icon;
                const isExpanded = expandedId === entry.id;

                return (
                  <>
                    <TableRow
                      key={entry.id}
                      className="border-border cursor-pointer hover:bg-accent/50"
                      onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                    >
                      <TableCell>
                        {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                        {format(new Date(entry.timestamp), "MMM d, yyyy, h:mm:ss a")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <ActorIcon className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-sm text-foreground truncate max-w-[150px]">{entry.actor_id}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <ActionIcon className={cn("h-3.5 w-3.5", meta.color)} />
                          <span className={cn("text-sm font-medium", meta.color)}>{meta.label}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {entry.resource_type || "—"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-[300px] truncate">
                        {generateSummary(entry)}
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow key={`${entry.id}-detail`} className="border-border bg-secondary/30">
                        <TableCell colSpan={6} className="p-4">
                          <div className="space-y-4">
                            {entry.details && Object.keys(entry.details).length > 0 && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-2">Details</p>
                                <pre className="p-3 rounded-lg bg-secondary text-xs font-mono text-foreground overflow-auto max-h-48">
                                  {JSON.stringify(entry.details, null, 2)}
                                </pre>
                              </div>
                            )}
                            {entry.previous_state && entry.new_state && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-2">State Changes</p>
                                <DiffView prev={entry.previous_state} next={entry.new_state} />
                              </div>
                            )}
                            {!entry.previous_state && entry.new_state && (
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-2">New State</p>
                                <pre className="p-3 rounded-lg bg-secondary text-xs font-mono text-foreground overflow-auto max-h-48">
                                  {JSON.stringify(entry.new_state, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
