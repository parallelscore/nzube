import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  Shield, GitPullRequest, Bot, Beaker, BarChart3, BookOpen, Plug,
  Server, GitMerge, ScrollText, ArrowRight
} from "lucide-react";

const workflows = [
  { icon: Shield, title: "Create & Manage Policies", desc: "Define governance rules in plain language or using templates. Scope them to environments and severities.", path: "/policies" },
  { icon: GitPullRequest, title: "Review Change Requests", desc: "Approve, reject, or escalate AI agent actions. Every decision is logged to the audit trail.", path: "/changes" },
  { icon: Bot, title: "Register AI Agents", desc: "Onboard agents with API keys, set trust levels, and monitor their behavior over time.", path: "/agents" },
  { icon: Beaker, title: "Run Simulations", desc: "Test infrastructure changes against your policies without executing anything. Safe sandbox environment.", path: "/simulate" },
  { icon: BarChart3, title: "Generate Reports", desc: "Export SOC2 and ISO 27001 compliance reports with full audit evidence.", path: "/reports" },
  { icon: Server, title: "Manage Environments", desc: "Configure production, staging, and development environments with different enforcement levels.", path: "/environments" },
  { icon: GitMerge, title: "Set Up Approval Chains", desc: "Create multi-step approval workflows triggered by risk level and environment.", path: "/approval-chains" },
  { icon: ScrollText, title: "Review Audit Log", desc: "Full immutable audit trail of every action, decision, and policy evaluation.", path: "/audit" },
];

const faqs = [
  {
    q: "How do I connect my Terraform pipeline?",
    a: "Use the submit-change API endpoint to send infrastructure change requests from your CI/CD pipeline. The API accepts JSON payloads describing the proposed change, and IntentOS evaluates them against your policies.",
    link: "/docs",
  },
  {
    q: "How do I register an AI agent?",
    a: "Go to the Agent Registry page and click 'Register Agent'. Give it a name, description, and authorized resources. You'll receive an API key to authenticate requests.",
    link: "/agents",
  },
  {
    q: "How do I generate a compliance report?",
    a: "Navigate to Reports, select a template (SOC2, ISO 27001, or Custom), choose your date range, and click Generate. Reports can be exported as PDF.",
    link: "/reports",
  },
  {
    q: "What do the trust scores mean?",
    a: "Trust scores range from 0-100 and reflect an agent's historical behavior. Agents start at 50. Approved actions increase the score, violations decrease it. Trust level (new/trusted/restricted) adjusts automatically.",
    link: "/agents",
  },
  {
    q: "How do I set up approval chains?",
    a: "Go to Settings → Approval Chains. Create a chain with steps (team lead, security review, etc.), set the risk level trigger, and assign it to an environment.",
    link: "/approval-chains",
  },
];

export default function GettingStarted() {
  const navigate = useNavigate();

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Getting Started</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Quick guides to help you get the most out of IntentOS.
        </p>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Key Workflows</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {workflows.map(({ icon: Icon, title, desc, path }) => (
            <Card key={path} className="bg-card border-border hover:border-primary/30 transition-colors cursor-pointer group" onClick={() => navigate(path)}>
              <CardContent className="p-4 flex items-start gap-3">
                <Icon className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-foreground">{title}</p>
                    <ArrowRight className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Simulation Walkthrough</h2>
        <Card className="bg-card border-border">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold shrink-0">1</div>
              <p className="text-sm text-foreground">Go to <Button variant="link" className="h-auto p-0 text-primary" onClick={() => navigate("/simulate")}>Simulate</Button> and enter a change title, resource type, and JSON config.</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold shrink-0">2</div>
              <p className="text-sm text-foreground">Click "Run Simulation" — IntentOS evaluates against all active policies using AI.</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold shrink-0">3</div>
              <p className="text-sm text-foreground">Review the decision (Auto-Approve / Flag for Review / Block), policy results, and reasoning trace.</p>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold shrink-0">4</div>
              <p className="text-sm text-foreground">Optionally save it as a real change request with full audit trail.</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Frequently Asked Questions</h2>
        <Accordion type="multiple" className="space-y-2">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="border border-border rounded-lg px-4 bg-card">
              <AccordionTrigger className="text-sm text-foreground hover:no-underline py-3">{faq.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground pb-3">
                {faq.a}{" "}
                <Button variant="link" className="h-auto p-0 text-primary text-sm" onClick={() => navigate(faq.link)}>
                  Go to page →
                </Button>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
}
