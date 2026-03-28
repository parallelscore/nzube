import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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

      {/* Terraform Apply Simulator */}
      <TerraformApplySimulator />
    </div>
  );
}
