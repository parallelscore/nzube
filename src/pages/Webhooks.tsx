import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { StatusBadge } from "@/components/StatusBadge";
import { Plus, Trash2, Copy, TestTube, ChevronDown, AlertTriangle, Webhook } from "lucide-react";
import { format } from "date-fns";

const EVENT_GROUPS = {
  "Change Requests": [
    "change_request.submitted",
    "change_request.auto_approved",
    "change_request.pending_review",
    "change_request.approved",
    "change_request.rejected",
    "change_request.blocked",
  ],
  Policies: [
    "policy.violation_detected",
    "policy.created",
    "policy.updated",
    "policy.conflict_detected",
  ],
  Agents: [
    "agent.trust_changed",
    "agent.suspended",
    "agent.violation_threshold",
  ],
};

const ALL_EVENTS = Object.values(EVENT_GROUPS).flat();

const PRESETS: Record<string, { name: string; events: string[]; guide: string; urlHint: string }> = {
  slack: {
    name: "Slack",
    events: ["change_request.blocked", "policy.violation_detected", "agent.trust_changed"],
    guide: "1. Go to your Slack workspace → Apps → Incoming Webhooks.\n2. Create a new webhook and select a channel.\n3. Copy the webhook URL and paste below.",
    urlHint: "https://hooks.slack.com/services/...",
  },
  pagerduty: {
    name: "PagerDuty",
    events: ["change_request.blocked", "agent.violation_threshold"],
    guide: "1. Go to PagerDuty → Services → your service → Integrations.\n2. Add a 'Events API v2' integration.\n3. Copy the integration URL.",
    urlHint: "https://events.pagerduty.com/v2/enqueue",
  },
  datadog: {
    name: "Datadog",
    events: ["change_request.blocked", "change_request.approved", "policy.violation_detected"],
    guide: "1. Go to Datadog → Integrations → Webhooks.\n2. Create a new webhook.\n3. Copy the webhook URL.",
    urlHint: "https://http-intake.logs.datadoghq.com/...",
  },
  generic: {
    name: "Generic",
    events: [],
    guide: "",
    urlHint: "https://your-endpoint.example.com/webhook",
  },
};

function generateSecret(): string {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(16).padStart(2, "0")).join("");
}

function maskUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.host}/****`;
  } catch {
    return "****";
  }
}

interface WebhookEndpoint {
  id: string;
  name: string;
  url: string;
  secret: string;
  events: string[];
  environment_filter: string[] | null;
  risk_level_filter: string[] | null;
  active: boolean;
  last_triggered_at: string | null;
  failure_count: number;
  created_by: string | null;
  created_at: string;
}

interface Delivery {
  id: string;
  event_type: string;
  response_status: number | null;
  success: boolean;
  attempted_at: string;
  duration_ms: number;
  payload: any;
  response_body: string | null;
}

export default function Webhooks() {
  const [endpoints, setEndpoints] = useState<WebhookEndpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [expandedDeliveries, setExpandedDeliveries] = useState<string | null>(null);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [expandedPayload, setExpandedPayload] = useState<string | null>(null);
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();

  // Form state
  const [formName, setFormName] = useState("");
  const [formUrl, setFormUrl] = useState("");
  const [formSecret, setFormSecret] = useState(generateSecret());
  const [formEvents, setFormEvents] = useState<string[]>([]);
  const [formActive, setFormActive] = useState(true);
  const [presetGuide, setPresetGuide] = useState("");

  useEffect(() => { fetchEndpoints(); }, []);

  const fetchEndpoints = async () => {
    const { data } = await supabase.from("webhook_endpoints").select("*").order("created_at", { ascending: false });
    setEndpoints((data || []) as unknown as WebhookEndpoint[]);
    setLoading(false);
  };

  const fetchDeliveries = async (endpointId: string) => {
    const { data } = await supabase.from("webhook_deliveries")
      .select("*")
      .eq("webhook_endpoint_id", endpointId)
      .order("attempted_at", { ascending: false })
      .limit(20);
    setDeliveries((data || []) as unknown as Delivery[]);
  };

  const toggleExpand = (id: string) => {
    if (expandedDeliveries === id) {
      setExpandedDeliveries(null);
    } else {
      setExpandedDeliveries(id);
      fetchDeliveries(id);
    }
  };

  const applyPreset = (key: string) => {
    const preset = PRESETS[key];
    setFormName(preset.name + " Alerts");
    setFormUrl("");
    setFormEvents(preset.events);
    setPresetGuide(preset.guide);
    setFormSecret(generateSecret());
    setDialogOpen(true);
  };

  const openCreateGeneric = () => {
    setFormName("");
    setFormUrl("");
    setFormEvents([]);
    setFormSecret(generateSecret());
    setPresetGuide("");
    setDialogOpen(true);
  };

  const toggleEvent = (evt: string) => {
    setFormEvents(prev => prev.includes(evt) ? prev.filter(e => e !== evt) : [...prev, evt]);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formUrl.trim()) {
      toast({ title: "Name and URL are required", variant: "destructive" });
      return;
    }
    if (formEvents.length === 0) {
      toast({ title: "Select at least one event", variant: "destructive" });
      return;
    }

    const { error } = await supabase.from("webhook_endpoints").insert({
      name: formName.trim(),
      url: formUrl.trim(),
      secret: formSecret,
      events: formEvents,
      active: formActive,
      created_by: user?.id,
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: "Webhook endpoint created" });
    setDialogOpen(false);
    fetchEndpoints();
  };

  const handleTest = async (ep: WebhookEndpoint) => {
    setTesting(ep.id);
    try {
      const { data, error } = await supabase.functions.invoke("dispatch-webhooks", {
        body: {
          event_type: "test.ping",
          data: { message: "Test event from IntentOS", endpoint_name: ep.name },
        },
      });

      if (error) throw error;
      const result = data?.results?.[0];
      if (result?.success) {
        toast({ title: "✅ Test successful", description: `Status ${result.status} in ${result.duration_ms}ms` });
      } else {
        toast({ title: "❌ Test failed", description: `Status ${result?.status || "timeout"}`, variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "Test failed", description: err.message, variant: "destructive" });
    }
    setTesting(null);
    if (expandedDeliveries === ep.id) fetchDeliveries(ep.id);
  };

  const handleDelete = async (id: string) => {
    await supabase.from("webhook_endpoints").delete().eq("id", id);
    toast({ title: "Webhook deleted" });
    fetchEndpoints();
  };

  const toggleActive = async (ep: WebhookEndpoint) => {
    await supabase.from("webhook_endpoints").update({ active: !ep.active, failure_count: 0 }).eq("id", ep.id);
    fetchEndpoints();
  };

  const copySecret = (secret: string) => {
    navigator.clipboard.writeText(secret);
    toast({ title: "Secret copied" });
  };

  const failingEndpoints = endpoints.filter(ep => ep.failure_count >= 5 && !ep.active);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Webhooks</h1>
          <p className="text-sm text-muted-foreground">Send IntentOS events to external observability and alerting tools</p>
        </div>
      </div>

      {/* Failure banner */}
      {failingEndpoints.length > 0 && (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-destructive/15 border border-destructive/30">
          <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
          <div>
            {failingEndpoints.map(ep => (
              <p key={ep.id} className="text-sm text-foreground">
                <span className="font-semibold">{ep.name}</span> has been deactivated after {ep.failure_count} consecutive failures.
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Presets */}
      {isAdmin && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Quick Setup</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(PRESETS).map(([key, preset]) => (
              <Card key={key} className="bg-card border-border hover:border-primary/30 transition-colors cursor-pointer" onClick={() => applyPreset(key)}>
                <CardContent className="p-4 text-center">
                  <Webhook className="h-6 w-6 mx-auto mb-2 text-primary" />
                  <p className="text-sm font-medium text-foreground">{preset.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{preset.events.length > 0 ? `${preset.events.length} recommended events` : "Custom configuration"}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Endpoints Table */}
      <Card className="bg-card border-border">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base text-foreground">Webhook Endpoints</CardTitle>
          {isAdmin && (
            <Button size="sm" onClick={openCreateGeneric}>
              <Plus className="h-4 w-4 mr-1" /> Create Webhook
            </Button>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-border">
                <TableHead>Name</TableHead>
                <TableHead>URL</TableHead>
                <TableHead>Events</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Triggered</TableHead>
                <TableHead>Failures</TableHead>
                {isAdmin && <TableHead className="text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Loading...</TableCell></TableRow>
              ) : endpoints.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No webhook endpoints configured</TableCell></TableRow>
              ) : (
                endpoints.map((ep) => (
                  <Collapsible key={ep.id} open={expandedDeliveries === ep.id} onOpenChange={() => toggleExpand(ep.id)} asChild>
                    <>
                      <TableRow className="border-border">
                        <TableCell>
                          <CollapsibleTrigger className="flex items-center gap-1.5 font-medium text-foreground hover:text-primary cursor-pointer">
                            <ChevronDown className={`h-3 w-3 transition-transform ${expandedDeliveries === ep.id ? "rotate-180" : ""}`} />
                            {ep.name}
                          </CollapsibleTrigger>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs font-mono">{maskUrl(ep.url)}</TableCell>
                        <TableCell className="text-muted-foreground text-xs">{ep.events.length} event{ep.events.length !== 1 ? "s" : ""}</TableCell>
                        <TableCell>
                          {isAdmin ? (
                            <Switch checked={ep.active} onCheckedChange={() => toggleActive(ep)} />
                          ) : (
                            <StatusBadge value={ep.active ? "active" : (ep.failure_count >= 5 ? "blocked" : "inactive")} />
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">
                          {ep.last_triggered_at ? format(new Date(ep.last_triggered_at), "MMM d, HH:mm") : "Never"}
                        </TableCell>
                        <TableCell>
                          <span className={`text-xs font-mono ${ep.failure_count > 0 ? "text-destructive" : "text-muted-foreground"}`}>
                            {ep.failure_count}
                          </span>
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-right space-x-1">
                            <Button variant="ghost" size="sm" onClick={() => handleTest(ep)} disabled={testing === ep.id}>
                              <TestTube className="h-3 w-3 mr-1" /> {testing === ep.id ? "..." : "Test"}
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(ep.id)}>
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                      <CollapsibleContent asChild>
                        <TableRow className="border-border bg-secondary/30">
                          <TableCell colSpan={7} className="p-4">
                            <p className="text-xs font-semibold text-muted-foreground mb-2">Recent Deliveries</p>
                            {deliveries.length === 0 ? (
                              <p className="text-xs text-muted-foreground">No deliveries yet</p>
                            ) : (
                              <div className="space-y-1">
                                {deliveries.map((d) => (
                                  <div key={d.id}>
                                    <div
                                      className="flex items-center gap-3 py-1.5 px-2 rounded text-xs cursor-pointer hover:bg-secondary"
                                      onClick={() => setExpandedPayload(expandedPayload === d.id ? null : d.id)}
                                    >
                                      <span className={`w-2 h-2 rounded-full shrink-0 ${d.success ? "bg-success" : "bg-destructive"}`} />
                                      <span className="text-muted-foreground font-mono">{d.event_type}</span>
                                      <span className="text-muted-foreground">{format(new Date(d.attempted_at), "HH:mm:ss")}</span>
                                      <span className={`font-mono ${d.success ? "text-success" : "text-destructive"}`}>
                                        {d.response_status || "ERR"}
                                      </span>
                                      <span className="text-muted-foreground">{d.duration_ms}ms</span>
                                    </div>
                                    {expandedPayload === d.id && (
                                      <pre className="mt-1 p-2 rounded bg-secondary text-[10px] font-mono text-muted-foreground overflow-auto max-h-40">
                                        {JSON.stringify(d.payload, null, 2)}
                                        {d.response_body && `\n\n--- Response ---\n${d.response_body}`}
                                      </pre>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      </CollapsibleContent>
                    </>
                  </Collapsible>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-auto bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Create Webhook Endpoint</DialogTitle>
          </DialogHeader>

          {presetGuide && (
            <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs text-muted-foreground whitespace-pre-line">
              {presetGuide}
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="Slack Alerts" className="bg-secondary" />
              </div>
              <div className="space-y-2">
                <Label>Webhook URL</Label>
                <Input value={formUrl} onChange={(e) => setFormUrl(e.target.value)} placeholder="https://..." className="bg-secondary" />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Signing Secret</Label>
              <div className="flex gap-2">
                <Input value={formSecret} onChange={(e) => setFormSecret(e.target.value)} className="bg-secondary font-mono text-xs" />
                <Button variant="outline" size="icon" onClick={() => copySecret(formSecret)}>
                  <Copy className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setFormSecret(generateSecret())}>
                  Regenerate
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Event Types</Label>
              {Object.entries(EVENT_GROUPS).map(([group, events]) => (
                <div key={group} className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted-foreground">{group}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {events.map((evt) => (
                      <label key={evt} className="flex items-center gap-2 text-xs text-foreground cursor-pointer p-1.5 rounded hover:bg-secondary">
                        <Checkbox checked={formEvents.includes(evt)} onCheckedChange={() => toggleEvent(evt)} />
                        {evt.split(".").pop()?.replace(/_/g, " ")}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Switch checked={formActive} onCheckedChange={setFormActive} />
              <Label>Active</Label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave}>Create Endpoint</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
