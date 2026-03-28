import { useState, useEffect, useRef, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield, ArrowRight, ChevronRight, CheckCircle, AlertTriangle, XCircle,
  Layers, ShieldAlert, GitBranch, Webhook, LayoutDashboard, PackageOpen,
  Bot, Clock, FileText, TrendingUp, TrendingDown, Minus, Lock, Fingerprint, Send
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarketingNav } from "@/components/marketing/MarketingNav";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { RequestAccessModal } from "@/components/marketing/RequestAccessModal";

// ── FadeIn ─────────────────────────────────────────────────────

function FadeIn({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.15 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

// ── Metric Box ─────────────────────────────────────────────────

function MetricBox({ items, accentClass }: { items: string[]; accentClass: string }) {
  return (
    <div className="flex flex-wrap gap-4 mt-8">
      {items.map((item, i) => (
        <div key={i} className="px-5 py-3 rounded-lg border border-border bg-card/50 text-sm font-semibold text-foreground">
          <span className={accentClass}>●</span>{" "}{item}
        </div>
      ))}
    </div>
  );
}

// ── Timeline Step ──────────────────────────────────────────────

interface TimelineStepProps {
  step: number;
  label: string;
  dotColor: string;
  isLast?: boolean;
}

function TimelineStep({ step, label, dotColor, isLast = false }: TimelineStepProps) {
  return (
    <div className="flex-1 min-w-[180px]">
      <div className="flex items-center">
        <div className={`h-3.5 w-3.5 rounded-full shrink-0 ${dotColor}`} />
        {!isLast && <div className="flex-1 h-px bg-border ml-2" />}
      </div>
      <div className="mt-3 pr-4">
        <p className="text-[10px] font-mono font-bold text-muted-foreground tracking-wider">STEP {step}</p>
        <p className="text-xs text-foreground mt-1 leading-relaxed">{label}</p>
      </div>
    </div>
  );
}

// ── Agent Table ────────────────────────────────────────────────

function AgentFleetTable() {
  const agents = [
    { name: "infra-agent-prod", score: 87, trend: "up", status: "Trusted", approved: 23, blocked: 0 },
    { name: "cost-optimizer-v2", score: 72, trend: "flat", status: "Standard", approved: 15, blocked: 2 },
    { name: "security-scanner", score: 95, trend: "up", status: "Trusted", approved: 8, blocked: 0 },
    { name: "dev-provisioner", score: 54, trend: "down", status: "Standard", approved: 11, blocked: 4 },
    { name: "experimental-ml-agent", score: 31, trend: "down", status: "Restricted", approved: 3, blocked: 7 },
  ];

  const scoreColor = (s: number) => s >= 80 ? "text-success" : s >= 40 ? "text-warning" : "text-destructive";
  const statusClass = (s: string) => {
    if (s === "Trusted") return "bg-success/10 text-success border-success/20";
    if (s === "Restricted") return "bg-destructive/10 text-destructive border-destructive/20";
    return "bg-warning/10 text-warning border-warning/20";
  };
  const TrendIcon = ({ trend }: { trend: string }) => {
    if (trend === "up") return <TrendingUp className="h-3 w-3 text-success" />;
    if (trend === "down") return <TrendingDown className="h-3 w-3 text-destructive" />;
    return <Minus className="h-3 w-3 text-muted-foreground" />;
  };

  return (
    <div className="rounded-xl border border-border bg-card/50 overflow-hidden">
      <div className="px-5 py-3 border-b border-border flex items-center gap-2">
        <Bot className="h-4 w-4 text-muted-foreground" />
        <span className="text-xs font-mono font-bold tracking-[0.1em] text-muted-foreground">AGENT FLEET OVERVIEW</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="px-5 py-3 text-[10px] font-mono font-bold tracking-wider text-muted-foreground">AGENT</th>
              <th className="px-5 py-3 text-[10px] font-mono font-bold tracking-wider text-muted-foreground">TRUST SCORE</th>
              <th className="px-5 py-3 text-[10px] font-mono font-bold tracking-wider text-muted-foreground">STATUS</th>
              <th className="px-5 py-3 text-[10px] font-mono font-bold tracking-wider text-muted-foreground">LAST 7 DAYS</th>
            </tr>
          </thead>
          <tbody>
            {agents.map((a) => (
              <tr key={a.name} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                <td className="px-5 py-3 font-mono text-xs text-foreground">{a.name}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className={`font-mono text-xs font-bold ${scoreColor(a.score)}`}>{a.score}/100</span>
                    <TrendIcon trend={a.trend} />
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${statusClass(a.status)}`}>{a.status}</span>
                </td>
                <td className="px-5 py-3 text-xs text-muted-foreground">
                  <span className="text-success">{a.approved} approved</span>
                  {a.blocked > 0 && <span className="text-destructive ml-2">{a.blocked} blocked</span>}
                  {a.blocked === 0 && <span className="text-muted-foreground ml-2">0 blocked</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Compliance Report Preview ──────────────────────────────────

function ComplianceReportPreview() {
  const rows = [
    { label: "Total Changes Evaluated", value: "1,247" },
    { label: "Policy Adherence Rate", value: "97.3%" },
    { label: "Violations Caught Pre-Execution", value: "34" },
    { label: "Manual Reviews Completed", value: "89" },
    { label: "Average Review Time", value: "14 minutes" },
    { label: "Immutable Log Entries", value: "4,891" },
  ];

  return (
    <div className="rounded-xl border border-border bg-card/80 overflow-hidden">
      <div className="px-6 py-4 border-b border-border bg-secondary/30">
        <p className="text-sm font-semibold text-foreground">Nzube Governance Report</p>
        <p className="text-xs text-muted-foreground mt-0.5">SOC2 Change Management Evidence</p>
      </div>
      <div className="px-6 py-3 border-b border-border">
        <p className="text-[10px] font-mono text-muted-foreground tracking-wider">PERIOD: Q1 2026 (Jan 1 – Mar 31)</p>
      </div>
      <div className="divide-y divide-border/50">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between px-6 py-3">
            <span className="text-xs text-muted-foreground">{r.label}</span>
            <span className="text-sm font-semibold text-foreground font-mono">{r.value}</span>
          </div>
        ))}
      </div>
      <div className="px-6 py-4 border-t border-border flex gap-3">
        <Button size="sm" variant="outline" className="text-xs gap-1.5">
          <FileText className="h-3 w-3" /> Export PDF
        </Button>
        <Button size="sm" variant="outline" className="text-xs gap-1.5">
          <FileText className="h-3 w-3" /> Export JSON
        </Button>
      </div>
    </div>
  );
}

// ── Secondary Use Case Card ────────────────────────────────────

function SecondaryCard({ icon: Icon, title, desc, accentColor }: { icon: any; title: string; desc: string; accentColor: string }) {
  return (
    <div className="p-6 rounded-xl border border-border bg-card/50 hover:border-primary/20 transition-colors" style={{ borderLeftColor: accentColor, borderLeftWidth: 3 }}>
      <div className="flex items-center gap-3 mb-3">
        <Icon className="h-5 w-5 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────

export default function UseCases() {
  const navigate = useNavigate();
  const [ctaOpen, setCtaOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <MarketingNav />
      <RequestAccessModal open={ctaOpen} onOpenChange={setCtaOpen} />

      {/* ═══ SECTION 1: HERO ═══ */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] rounded-full bg-primary/5 blur-[120px]" />

        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <FadeIn>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight">
              You already have the problem.{" "}
              <span className="bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">
                Here's what solving it looks like.
              </span>
            </h1>
          </FadeIn>
          <FadeIn delay={100}>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto mt-8">
              Nzube is deployed by infrastructure teams, compliance organizations, and engineering leaders
              who need to govern autonomous AI at enterprise scale. Here's how they use it.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* ═══ USE CASE 1 ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-6">USE CASE 01</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-3xl">
              Govern AI-assisted infrastructure provisioning
            </h2>
          </FadeIn>

          <div className="grid lg:grid-cols-2 gap-12 mt-12">
            <FadeIn delay={100}>
              <div>
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-destructive mb-4">THE PROBLEM</p>
                <p className="text-muted-foreground leading-relaxed">
                  Your team uses AI agents or copilots to provision cloud infrastructure — spinning up EC2 instances,
                  configuring security groups, creating databases. The agents are fast. But without governance, they
                  create public-facing resources, skip encryption, miss tagging requirements, and blow past cost limits.
                  You find out after the damage is done.
                </p>
              </div>
            </FadeIn>
            <FadeIn delay={200}>
              <div>
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-success mb-4">WITH NZUBE</p>
                <p className="text-muted-foreground leading-relaxed">
                  Every AI-initiated infrastructure change passes through Nzube before execution. Policies like
                  "all production databases must be encrypted" and "no security group allows unrestricted ingress"
                  are enforced automatically. Violations are blocked in real-time. Your team gets speed without
                  sacrificing compliance.
                </p>
              </div>
            </FadeIn>
          </div>

          <FadeIn delay={300}>
            <div className="mt-16">
              <p className="text-[10px] font-mono font-bold tracking-[0.2em] text-muted-foreground mb-8">WHAT THIS LOOKS LIKE IN PRACTICE</p>
              <div className="flex flex-wrap gap-y-6">
                <TimelineStep step={1} label="Agent proposes: Provision RDS instance for user-service in production" dotColor="bg-muted-foreground" />
                <TimelineStep step={2} label="Nzube evaluates against 14 active policies in 1.2 seconds" dotColor="bg-info" />
                <TimelineStep step={3} label="Violation detected: publicly_accessible set to true" dotColor="bg-destructive" />
                <TimelineStep step={4} label="Request blocked. Notification sent to platform-eng-lead via Slack" dotColor="bg-warning" />
                <TimelineStep step={5} label="Agent resubmits with corrected config. Auto-approved. Trace logged." dotColor="bg-success" isLast />
              </div>
            </div>
          </FadeIn>

          <FadeIn delay={400}>
            <MetricBox items={["75% faster provisioning", "100% pre-execution policy evaluation", "Zero unreviewed production changes"]} accentClass="text-primary" />
          </FadeIn>
        </div>
      </section>

      {/* ═══ USE CASE 2 ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-info mb-6">USE CASE 02</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-3xl">
              Generate SOC2 and ISO 27001 evidence automatically
            </h2>
          </FadeIn>

          <div className="grid lg:grid-cols-2 gap-12 mt-12">
            <FadeIn delay={100}>
              <div>
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-destructive mb-4">THE PROBLEM</p>
                <p className="text-muted-foreground leading-relaxed">
                  Every quarter, your compliance team scrambles to compile audit evidence. They chase down change logs,
                  screenshot approval emails, manually document who approved what and when. Half the evidence is
                  incomplete. The auditor flags gaps. Your team spends 200+ hours per quarter on evidence collection
                  — time that should go toward actually improving security.
                </p>
              </div>
            </FadeIn>
            <FadeIn delay={200}>
              <div>
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-success mb-4">WITH NZUBE</p>
                <p className="text-muted-foreground leading-relaxed">
                  Nzube generates compliance-grade audit evidence as a byproduct of normal operations. Every change
                  request, policy evaluation, approval decision, and reasoning trace is captured in an immutable ledger.
                  When audit time comes, generate a formatted SOC2 report in one click. Hand it to your auditor. Done.
                </p>
              </div>
            </FadeIn>
          </div>

          <FadeIn delay={300}>
            <div className="mt-16">
              <p className="text-[10px] font-mono font-bold tracking-[0.2em] text-muted-foreground mb-8">WHAT YOUR AUDITOR SEES</p>
              <div className="max-w-xl">
                <ComplianceReportPreview />
              </div>
            </div>
          </FadeIn>

          <FadeIn delay={400}>
            <MetricBox items={["200+ hours saved per quarter", "100% of actions traceable", "One-click audit reports"]} accentClass="text-info" />
          </FadeIn>
        </div>
      </section>

      {/* ═══ USE CASE 3 ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-success mb-6">USE CASE 03</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-3xl">
              Control 50 AI agents like one aligned workforce
            </h2>
          </FadeIn>

          <div className="grid lg:grid-cols-2 gap-12 mt-12">
            <FadeIn delay={100}>
              <div>
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-destructive mb-4">THE PROBLEM</p>
                <p className="text-muted-foreground leading-relaxed">
                  Your organization has deployed AI agents across infrastructure, security scanning, cost optimization,
                  and developer tooling. Each team built their own. No one has a unified view of what they're all doing.
                  When one agent conflicts with another — the cost optimizer downsizes an instance the reliability agent
                  just scaled up — you find out from a production incident, not a dashboard.
                </p>
              </div>
            </FadeIn>
            <FadeIn delay={200}>
              <div>
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-success mb-4">WITH NZUBE</p>
                <p className="text-muted-foreground leading-relaxed">
                  Nzube provides a single registry for every AI agent in your organization. Each agent is
                  authenticated, authorized for specific resources and environments, and assigned a dynamic trust
                  score based on behavior. Agents that consistently comply earn broader autonomy. Agents that
                  violate policies get restricted automatically. You see everything in one dashboard.
                </p>
              </div>
            </FadeIn>
          </div>

          <FadeIn delay={300}>
            <div className="mt-16">
              <p className="text-[10px] font-mono font-bold tracking-[0.2em] text-muted-foreground mb-8">YOUR AGENT FLEET AT A GLANCE</p>
              <AgentFleetTable />
            </div>
          </FadeIn>

          <FadeIn delay={400}>
            <MetricBox items={["100% agent visibility", "Automatic trust-based governance", "Zero shadow AI"]} accentClass="text-success" />
          </FadeIn>
        </div>
      </section>

      {/* ═══ USE CASE 4: CROSS-ENVIRONMENT AGENT LOANS ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-6">USE CASE 04</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-3xl">
              Loan agents across teams without losing governance
            </h2>
          </FadeIn>

          <div className="grid lg:grid-cols-2 gap-12 mt-12">
            <FadeIn delay={100}>
              <div>
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-destructive mb-4">THE PROBLEM</p>
                <p className="text-muted-foreground leading-relaxed">
                  Marketing built a great content-optimization agent. Sales wants to borrow it for outbound campaigns.
                  But how do you verify the agent's compliance history without exposing its private training data?
                  How do you enforce Sales' budget constraints on an agent that was built for Marketing's environment?
                  Today, you either rebuild the agent from scratch or accept the risk of running it ungoverned.
                </p>
              </div>
            </FadeIn>
            <FadeIn delay={200}>
              <div>
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-success mb-4">WITH NZUBE</p>
                <p className="text-muted-foreground leading-relaxed">
                  Every agent has a Sovereign Identity — a W3C-compliant DID document carrying trust score, compliance
                  certifications, and policy lineage. When Marketing loans an agent to Sales, Nzube issues a Verifiable
                  Credential that proves the agent's governance history without exposing private configuration. The
                  receiving environment applies its own policies via the Policy Mesh. Zero-knowledge. Full accountability.
                </p>
              </div>
            </FadeIn>
          </div>

          <FadeIn delay={300}>
            <div className="mt-16">
              <p className="text-[10px] font-mono font-bold tracking-[0.2em] text-muted-foreground mb-8">WHAT THIS LOOKS LIKE IN PRACTICE</p>
              <div className="flex flex-wrap gap-y-6">
                <TimelineStep step={1} label="Admin selects agent 'content-optimizer' and initiates cross-env loan" dotColor="bg-muted-foreground" />
                <TimelineStep step={2} label="Nzube issues Verifiable Credential: trust score 87, SOC2 compliant" dotColor="bg-primary" />
                <TimelineStep step={3} label="Sales environment validates credential against DID document" dotColor="bg-info" />
                <TimelineStep step={4} label="Sales' Policy Mesh applies local budget + compliance rules" dotColor="bg-warning" />
                <TimelineStep step={5} label="Agent operates in Sales with full governance. Credential expires in 24h." dotColor="bg-success" isLast />
              </div>
            </div>
          </FadeIn>

          <FadeIn delay={400}>
            <MetricBox items={["Zero private data exposed", "Full governance in receiving environment", "Cryptographically verifiable trust"]} accentClass="text-primary" />
          </FadeIn>
        </div>
      </section>

      {/* ═══ SECONDARY USE CASES ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-muted-foreground mb-6">MORE USE CASES</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-3xl">
              Wherever AI makes decisions, Nzube provides governance.
            </h2>
          </FadeIn>

          <FadeIn delay={200}>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-16">
              <SecondaryCard icon={Layers} title="Hierarchical Policy Mesh" desc="Global safety rules propagate automatically. Compliance tightens locally. Culture policies override freely. One governance tree, zero duplication." accentColor="#D4AF37" />
              <SecondaryCard icon={ShieldAlert} title="Automated Incident Prevention" desc="When an agent's trust score drops below threshold, Nzube automatically restricts its permissions and escalates pending requests. Incidents prevented, not responded to." accentColor="#F87171" />
              <SecondaryCard icon={Fingerprint} title="Sovereign Agent Identity" desc="W3C-compliant DID documents carry trust scores, compliance certs, and policy lineage across organizational boundaries. Every agent has a cryptographic passport." accentColor="#818CF8" />
              <SecondaryCard icon={GitBranch} title="Cross-Team Approval Workflows" desc="High-risk changes in production require sign-off from both the requesting team's lead and a security reviewer. Approval chains are configurable per environment and risk level." accentColor="#60A5FA" />
              <SecondaryCard icon={Webhook} title="Webhook-Driven Alerting" desc="Pipe every governance event into Slack, PagerDuty, or Datadog via outbound webhooks. Get notified the moment an agent is blocked or a policy is violated." accentColor="#FBBF24" />
              <SecondaryCard icon={Send} title="Tamper-Evident Proof of Intent" desc="Every decision generates a SHA-256 chained block with context hash, PII redaction manifest, and HMAC-signed intent. Immutable. HIPAA-ready. SOC2-compliant." accentColor="#34D399" />
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══ CTA ═══ */}
      <section className="py-24 border-t border-border/50 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full bg-primary/5 blur-[100px]" />
        <div className="relative max-w-3xl mx-auto px-6 text-center">
          <FadeIn>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight">Find your use case?</h2>
          </FadeIn>
          <FadeIn delay={100}>
            <p className="text-muted-foreground mt-6 max-w-lg mx-auto leading-relaxed">
              Let's walk through how Nzube fits your specific stack and team structure.
            </p>
          </FadeIn>
          <FadeIn delay={200}>
            <div className="flex flex-wrap justify-center gap-4 mt-10">
              <Button size="lg" onClick={() => setCtaOpen(true)} className="gap-2 glow-primary">
                Request a Demo <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" className="gap-2" onClick={() => navigate("/docs")}>
                Read the Docs <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
