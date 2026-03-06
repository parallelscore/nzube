import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Copy, Send, CheckCircle, XCircle, AlertTriangle, BookOpen, Code2 } from "lucide-react";

const API_BASE = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/submit-change`;

const EXAMPLE_REQUEST = {
  title: "Provision staging RDS instance",
  description: "Setting up a new PostgreSQL RDS instance for the staging environment",
  resource_type: "rds_instance",
  proposed_config: {
    engine: "postgres",
    instance_class: "db.t3.medium",
    storage_encrypted: true,
    publicly_accessible: false,
    multi_az: false,
    backup_retention_period: 7,
    region: "us-east-1",
    tags: {
      environment: "staging",
      cost_center: "engineering",
      team: "backend",
    },
  },
};

const EXAMPLE_APPROVED = {
  change_request_id: "550e8400-e29b-41d4-a716-446655440000",
  status: "auto_approved",
  risk_level: "low",
  policies_evaluated: 15,
  policies_passed: 15,
  policies_failed: 0,
  reasoning_summary: "All policies passed. The proposed RDS instance is encrypted, not publicly accessible, and properly tagged.",
  violations: [],
};

const EXAMPLE_BLOCKED = {
  change_request_id: "550e8400-e29b-41d4-a716-446655440001",
  status: "blocked",
  risk_level: "high",
  policies_evaluated: 15,
  policies_passed: 12,
  policies_failed: 3,
  reasoning_summary: "Critical policy violations detected. The instance is publicly accessible and missing required encryption.",
  violations: [
    { policy: "No Public Database Access", result: "fail", remediation: "Set publicly_accessible to false" },
    { policy: "Encryption Required for Data Stores", result: "fail", remediation: "Enable storage_encrypted" },
    { policy: "Multi-AZ for Production", result: "warning", remediation: "Consider enabling multi_az for high availability" },
  ],
};

const EXAMPLE_PENDING = {
  change_request_id: "550e8400-e29b-41d4-a716-446655440002",
  status: "pending_review",
  risk_level: "medium",
  policies_evaluated: 15,
  policies_passed: 13,
  policies_failed: 2,
  reasoning_summary: "Some policies failed with medium severity. Manual review recommended before proceeding.",
  violations: [
    { policy: "Required Tags Policy", result: "fail", remediation: "Add 'owner' tag to the resource" },
    { policy: "Backup Retention Policy", result: "warning", remediation: "Consider increasing backup retention to 14 days" },
  ],
};

const ERROR_401 = { error: "unauthorized", message: "Invalid API key" };
const ERROR_400 = { error: "validation_failed", details: ["title is required", "resource_type must be one of: ec2_instance, s3_bucket, ..."] };
const ERROR_403 = { error: "unauthorized_resource", message: "Agent 'dev-provisioner-beta' is not authorized to modify rds_instance resources" };

const PYTHON_SNIPPET = `import requests

response = requests.post(
    "${API_BASE}",
    headers={
        "Authorization": "Bearer your-agent-api-key",
        "Content-Type": "application/json"
    },
    json={
        "title": "Provision staging RDS instance",
        "description": "Setting up a PostgreSQL RDS for staging",
        "resource_type": "rds_instance",
        "proposed_config": {
            "engine": "postgres",
            "instance_class": "db.t3.medium",
            "storage_encrypted": True,
            "publicly_accessible": False,
            "tags": {"environment": "staging"}
        }
    }
)

print(response.json())`;

const JS_SNIPPET = `const response = await fetch(
  "${API_BASE}",
  {
    method: "POST",
    headers: {
      "Authorization": "Bearer your-agent-api-key",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      title: "Provision staging RDS instance",
      description: "Setting up a PostgreSQL RDS for staging",
      resource_type: "rds_instance",
      proposed_config: {
        engine: "postgres",
        instance_class: "db.t3.medium",
        storage_encrypted: true,
        publicly_accessible: false,
        tags: { environment: "staging" }
      }
    })
  }
);

const data = await response.json();
console.log(data);`;

function CodeBlock({ code, language }: { code: string; language: string }) {
  const { toast } = useToast();
  return (
    <div className="relative">
      <div className="flex items-center justify-between px-4 py-2 bg-muted rounded-t-lg border border-border border-b-0">
        <span className="text-xs font-medium text-muted-foreground uppercase">{language}</span>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 text-xs"
          onClick={() => {
            navigator.clipboard.writeText(code);
            toast({ title: "Copied!" });
          }}
        >
          <Copy className="h-3 w-3 mr-1" /> Copy
        </Button>
      </div>
      <pre className="p-4 rounded-b-lg border border-border bg-secondary overflow-auto text-xs font-mono text-foreground">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function JsonBlock({ data, label }: { data: any; label?: string }) {
  const { toast } = useToast();
  const json = JSON.stringify(data, null, 2);
  return (
    <div className="relative">
      {label && (
        <div className="flex items-center justify-between px-4 py-2 bg-muted rounded-t-lg border border-border border-b-0">
          <span className="text-xs font-medium text-muted-foreground">{label}</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-xs"
            onClick={() => {
              navigator.clipboard.writeText(json);
              toast({ title: "Copied!" });
            }}
          >
            <Copy className="h-3 w-3 mr-1" /> Copy
          </Button>
        </div>
      )}
      <pre className={`p-4 border border-border bg-secondary overflow-auto text-xs font-mono text-foreground ${label ? "rounded-b-lg" : "rounded-lg"}`}>
        <code>{json}</code>
      </pre>
    </div>
  );
}

function StatusIcon({ status }: { status: string }) {
  if (status === "auto_approved") return <CheckCircle className="h-4 w-4 text-success" />;
  if (status === "blocked") return <XCircle className="h-4 w-4 text-destructive" />;
  return <AlertTriangle className="h-4 w-4 text-warning" />;
}

// ─── Field table ─────────────────────────
const FIELDS = [
  { name: "title", type: "string", required: true, desc: "Short title describing the infrastructure change" },
  { name: "description", type: "string", required: false, desc: "Detailed description of the change and its purpose" },
  { name: "resource_type", type: "string", required: true, desc: "One of: ec2_instance, s3_bucket, rds_instance, security_group, iam_role, vpc, lambda_function, ecs_service, load_balancer, github_repository, github_branch_protection, github_action, k8s_deployment, k8s_pod, k8s_service, k8s_namespace, stripe_api_key, stripe_webhook, stripe_refund" },
  { name: "proposed_config", type: "object", required: true, desc: "JSON object with the proposed resource configuration" },
];

export default function ApiDocs() {
  const [tryItBody, setTryItBody] = useState(JSON.stringify(EXAMPLE_REQUEST, null, 2));
  const [tryItKey, setTryItKey] = useState("");
  const [tryItResponse, setTryItResponse] = useState<string | null>(null);
  const [tryItLoading, setTryItLoading] = useState(false);
  const { toast } = useToast();

  const sendRequest = async () => {
    if (!tryItKey) {
      toast({ title: "API key required", description: "Enter your agent API key to test.", variant: "destructive" });
      return;
    }

    setTryItLoading(true);
    setTryItResponse(null);

    try {
      const resp = await fetch(API_BASE, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tryItKey}`,
          "Content-Type": "application/json",
        },
        body: tryItBody,
      });
      const data = await resp.json();
      setTryItResponse(JSON.stringify(data, null, 2));
    } catch (e: any) {
      setTryItResponse(JSON.stringify({ error: "request_failed", message: e.message }, null, 2));
    }

    setTryItLoading(false);
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <BookOpen className="h-6 w-6" /> API Documentation
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Submit infrastructure change requests programmatically for AI-powered policy evaluation.
        </p>
      </div>

      {/* Endpoint */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base">Endpoint</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge className="bg-primary text-primary-foreground">POST</Badge>
            <code className="text-sm font-mono text-foreground bg-secondary px-3 py-1.5 rounded-md flex-1 overflow-auto">
              {API_BASE}
            </code>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Headers</p>
            <div className="bg-secondary rounded-lg p-3 space-y-1 text-xs font-mono text-muted-foreground">
              <p>Authorization: Bearer &lt;agent_api_key&gt;</p>
              <p>Content-Type: application/json</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Request Body Schema */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base">Request Body Schema</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border border-border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted">
                  <th className="text-left px-4 py-2 text-muted-foreground font-medium">Field</th>
                  <th className="text-left px-4 py-2 text-muted-foreground font-medium">Type</th>
                  <th className="text-left px-4 py-2 text-muted-foreground font-medium">Required</th>
                  <th className="text-left px-4 py-2 text-muted-foreground font-medium">Description</th>
                </tr>
              </thead>
              <tbody>
                {FIELDS.map((f) => (
                  <tr key={f.name} className="border-t border-border">
                    <td className="px-4 py-2 font-mono text-foreground">{f.name}</td>
                    <td className="px-4 py-2 text-muted-foreground">{f.type}</td>
                    <td className="px-4 py-2">
                      {f.required ? (
                        <Badge variant="outline" className="text-xs bg-destructive/10 text-destructive border-destructive/30">Required</Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs">Optional</Badge>
                      )}
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">{f.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Example Request */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base">Example Request</CardTitle>
        </CardHeader>
        <CardContent>
          <JsonBlock data={EXAMPLE_REQUEST} label="Request Body" />
        </CardContent>
      </Card>

      {/* Example Responses */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base">Example Responses</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="approved">
            <TabsList className="bg-secondary">
              <TabsTrigger value="approved" className="gap-1"><CheckCircle className="h-3 w-3" /> Approved</TabsTrigger>
              <TabsTrigger value="pending" className="gap-1"><AlertTriangle className="h-3 w-3" /> Pending</TabsTrigger>
              <TabsTrigger value="blocked" className="gap-1"><XCircle className="h-3 w-3" /> Blocked</TabsTrigger>
            </TabsList>
            <TabsContent value="approved" className="mt-4">
              <JsonBlock data={EXAMPLE_APPROVED} label="200 OK — Auto-Approved" />
            </TabsContent>
            <TabsContent value="pending" className="mt-4">
              <JsonBlock data={EXAMPLE_PENDING} label="200 OK — Pending Review" />
            </TabsContent>
            <TabsContent value="blocked" className="mt-4">
              <JsonBlock data={EXAMPLE_BLOCKED} label="200 OK — Blocked" />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Error Responses */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base">Error Responses</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30">401</Badge>
              <span className="text-sm text-foreground font-medium">Unauthorized</span>
            </div>
            <JsonBlock data={ERROR_401} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-warning/10 text-warning border-warning/30">400</Badge>
              <span className="text-sm text-foreground font-medium">Validation Failed</span>
            </div>
            <JsonBlock data={ERROR_400} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30">403</Badge>
              <span className="text-sm text-foreground font-medium">Unauthorized Resource</span>
            </div>
            <JsonBlock data={ERROR_403} />
          </div>
        </CardContent>
      </Card>

      {/* Code Snippets */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Code2 className="h-4 w-4" /> Code Snippets
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="python">
            <TabsList className="bg-secondary">
              <TabsTrigger value="python">Python</TabsTrigger>
              <TabsTrigger value="javascript">JavaScript</TabsTrigger>
            </TabsList>
            <TabsContent value="python" className="mt-4">
              <CodeBlock code={PYTHON_SNIPPET} language="python" />
            </TabsContent>
            <TabsContent value="javascript" className="mt-4">
              <CodeBlock code={JS_SNIPPET} language="javascript" />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Try It */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Send className="h-4 w-4" /> Try It
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Agent API Key</label>
            <input
              type="password"
              value={tryItKey}
              onChange={(e) => setTryItKey(e.target.value)}
              placeholder="Paste your agent API key..."
              className="flex h-10 w-full rounded-md border border-input bg-secondary px-3 py-2 text-sm font-mono placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Request Body</label>
            <Textarea
              value={tryItBody}
              onChange={(e) => setTryItBody(e.target.value)}
              className="bg-secondary font-mono text-xs min-h-[200px]"
            />
          </div>
          <Button onClick={sendRequest} disabled={tryItLoading} className="gap-2">
            <Send className="h-4 w-4" /> {tryItLoading ? "Sending..." : "Send Request"}
          </Button>
          {tryItResponse && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Response</label>
              <pre className="p-4 rounded-lg border border-border bg-secondary overflow-auto text-xs font-mono text-foreground max-h-[400px]">
                {tryItResponse}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
