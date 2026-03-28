import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/StatusBadge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { evaluatePolicy, classifyRisk, recommendRouting, type EvaluationResult } from "@/lib/policy-evaluator";
import { Cloud, Shield, Bell, AlertOctagon, GitBranch, Plug } from "lucide-react";
import { TerraformApplySimulator } from "@/components/integrations/TerraformApplySimulator";

interface Integration {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  status: "connected" | "ready";
}

const INTEGRATIONS: Integration[] = [
  {
    id: "terraform",
    name: "Terraform Cloud",
    description: "Intercept and evaluate Terraform plans before they are applied to your infrastructure.",
    icon: <Cloud className="h-6 w-6" />,
    status: "ready",
  },
  {
    id: "aws-cloudtrail",
    name: "AWS CloudTrail",
    description: "Monitor and audit AWS API calls for compliance and security analysis.",
    icon: <Shield className="h-6 w-6" />,
    status: "ready",
  },
  {
    id: "slack",
    name: "Slack Notifications",
    description: "Send real-time alerts to Slack channels when changes require review or violate policies.",
    icon: <Bell className="h-6 w-6" />,
    status: "ready",
  },
  {
    id: "pagerduty",
    name: "PagerDuty",
    description: "Escalate critical policy violations and blocked changes to on-call engineers.",
    icon: <AlertOctagon className="h-6 w-6" />,
    status: "ready",
  },
  {
    id: "github-actions",
    name: "GitHub Actions",
    description: "Trigger policy evaluations as part of your CI/CD pipeline on pull requests.",
    icon: <GitBranch className="h-6 w-6" />,
    status: "ready",
  },
];


export default function Integrations() {
  const [configOpen, setConfigOpen] = useState<string | null>(null);
  const [tfInput, setTfInput] = useState(SAMPLE_TF_PLAN);
  const [tfResults, setTfResults] = useState<{ resource: string; results: EvaluationResult[]; risk: string; routing: string }[] | null>(null);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const { toast } = useToast();

  const runTerraformEval = async () => {
    let plan: any;
    try {
      plan = JSON.parse(tfInput);
    } catch {
      toast({ title: "Invalid JSON", description: "Please enter valid Terraform plan JSON.", variant: "destructive" });
      return;
    }

    // Fetch policies if not loaded
    let activePolicies = policies;
    if (activePolicies.length === 0) {
      const { data } = await supabase.from("policies").select("*").eq("status", "active");
      activePolicies = data || [];
      setPolicies(activePolicies);
    }

    const resources = mapTerraformToConfig(plan);
    if (resources.length === 0) {
      toast({ title: "No resources", description: "No resource_changes found in the plan.", variant: "destructive" });
      return;
    }

    const allResults = resources.map(({ resourceType, config }) => {
      const evalResults = activePolicies.map(p => evaluatePolicy(p, resourceType, config));
      const risk = classifyRisk(evalResults);
      const failCount = evalResults.filter(r => r.result === "fail").length;
      const routing = recommendRouting(risk, failCount);
      return { resource: `${resourceType}`, results: evalResults, risk, routing };
    });

    setTfResults(allResults);
  };

  const resultIcon = (r: string) => {
    if (r === "pass") return <CheckCircle className="h-4 w-4 text-success shrink-0" />;
    if (r === "fail") return <XCircle className="h-4 w-4 text-destructive shrink-0" />;
    return <AlertTriangle className="h-4 w-4 text-warning shrink-0" />;
  };

  const selectedIntegration = INTEGRATIONS.find(i => i.id === configOpen);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Integrations</h1>
        <p className="text-sm text-muted-foreground">Connect Nzube to your infrastructure toolchain</p>
      </div>

      {/* Integration Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {INTEGRATIONS.map((integration) => (
          <Card key={integration.id} className="bg-card border-border hover:border-primary/30 transition-colors">
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-secondary text-primary">
                    {integration.icon}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{integration.name}</p>
                    <Badge variant="outline" className="mt-1 text-[10px] border-primary/30 text-primary">
                      Ready to Connect
                    </Badge>
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{integration.description}</p>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setConfigOpen(integration.id)}
              >
                <Plug className="h-3.5 w-3.5 mr-2" />
                Configure
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Configure Modal */}
      <Dialog open={!!configOpen} onOpenChange={() => setConfigOpen(null)}>
        <DialogContent className="bg-card border-border sm:max-w-md">
          {selectedIntegration && (
            <>
              <DialogHeader>
                <DialogTitle className="text-foreground flex items-center gap-2">
                  {selectedIntegration.icon}
                  {selectedIntegration.name}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label className="text-muted-foreground">API Key</Label>
                  <Input disabled placeholder="Coming Soon" className="bg-secondary opacity-60" />
                  <p className="text-xs text-muted-foreground">API key integration is coming in a future release.</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Webhook URL</Label>
                  <Input disabled placeholder="Coming Soon" className="bg-secondary opacity-60" />
                  <p className="text-xs text-muted-foreground">Webhook endpoint will be auto-generated when available.</p>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                  <div>
                    <p className="text-sm font-medium text-foreground">Enable Integration</p>
                    <p className="text-xs text-muted-foreground">Activate when configured</p>
                  </div>
                  <Switch disabled />
                </div>
                <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                  <p className="text-xs text-primary font-medium">🚀 Coming Soon</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    This integration is on our roadmap. You'll be notified when it becomes available.
                  </p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Webhook Simulator */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base text-foreground flex items-center gap-2">
            <Beaker className="h-4 w-4 text-primary" />
            Webhook Simulator — Terraform Plan Evaluator
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Paste a Terraform plan JSON to see how Nzube would evaluate the proposed changes.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={tfInput}
            onChange={(e) => setTfInput(e.target.value)}
            className="bg-secondary font-mono text-xs min-h-[200px]"
            placeholder="Paste Terraform plan JSON here..."
          />
          <Button onClick={runTerraformEval} className="gap-2">
            <Beaker className="h-4 w-4" /> Evaluate Plan
          </Button>

          {tfResults && (
            <div className="space-y-4 pt-4 border-t border-border">
              {tfResults.map((res, ri) => (
                <div key={ri} className="space-y-2">
                  <div className="flex items-center gap-3">
                    <p className="text-sm font-semibold text-foreground font-mono">{res.resource}</p>
                    <StatusBadge value={res.risk} />
                    <Badge variant="outline" className="text-xs">{res.routing}</Badge>
                  </div>
                  <div className="space-y-1.5 pl-2">
                    {res.results.filter(r => r.result !== "pass" || res.results.length <= 6).slice(0, 8).map((r, i) => (
                      <div key={i} className="flex items-start gap-2 p-2 rounded bg-secondary">
                        {resultIcon(r.result)}
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground">{r.policyName}</p>
                          <p className="text-xs text-muted-foreground">{r.reasoning}</p>
                        </div>
                      </div>
                    ))}
                    {res.results.length > 8 && (
                      <p className="text-xs text-muted-foreground pl-6">+ {res.results.length - 8} more evaluations</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
