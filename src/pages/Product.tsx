import { useState, useEffect, useRef, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield, ArrowRight, Lock, FileText, TrendingUp, Terminal, Bot, GitBranch,
  CheckCircle, AlertTriangle, XCircle, ChevronRight, Zap, Eye, Database,
  Server, Cloud, MessageSquare, Bell, BarChart3, Search
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrustScoreGauge } from "@/components/TrustScoreGauge";

// ── Shared Utilities ───────────────────────────────────────────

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

// ── Architecture Diagram ───────────────────────────────────────

function ArchitectureDiagram() {
  const sources = [
    { label: "Platform Engineer", icon: Terminal },
    { label: "AI Agent (API)", icon: Bot },
    { label: "CI/CD Pipeline", icon: GitBranch },
  ];

  const modules = [
    { label: "Semantic Intake", desc: "Parses natural language into structured goals" },
    { label: "Policy Engine", desc: "Evaluates against constitutional hierarchy" },
    { label: "Risk Classifier", desc: "Scores risk level, routes decision" },
    { label: "Reasoning Generator", desc: "Produces full audit trace" },
  ];

  const outcomes = [
    { label: "Auto-Approved", icon: CheckCircle, color: "text-success", borderColor: "border-success/30", bgColor: "bg-success/5" },
    { label: "Escalated for Review", icon: AlertTriangle, color: "text-warning", borderColor: "border-warning/30", bgColor: "bg-warning/5" },
    { label: "Blocked", icon: XCircle, color: "text-destructive", borderColor: "border-destructive/30", bgColor: "bg-destructive/5" },
  ];

  return (
    <div className="relative">
      {/* Mobile: stack vertically. Desktop: 3 columns */}
      <div className="grid lg:grid-cols-[200px_1fr_200px] gap-6 lg:gap-4 items-stretch">
        {/* Column 1: Sources */}
        <div className="space-y-3 flex flex-col justify-center">
          <p className="text-[10px] font-mono font-bold tracking-[0.2em] text-muted-foreground text-center mb-2">INTENT SOURCES</p>
          {sources.map((s) => (
            <div
              key={s.label}
              className="group p-4 rounded-lg border border-border bg-card/50 hover:border-primary/40 hover:shadow-[0_0_20px_-6px_hsl(var(--primary)/0.3)] transition-all duration-300 flex items-center gap-3"
            >
              <s.icon className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="text-xs font-medium text-foreground">{s.label}</span>
            </div>
          ))}
        </div>

        {/* Column 2: IntentOS Core */}
        <div className="relative rounded-xl border border-primary/20 bg-card/30 p-6 shadow-[0_0_40px_-10px_hsl(var(--primary)/0.15)]">
          <div className="flex items-center gap-2 mb-6">
            <Shield className="h-4 w-4 text-primary" />
            <span className="text-xs font-mono font-bold tracking-[0.15em] text-primary">INTENTOS GOVERNANCE LAYER</span>
          </div>
          <div className="space-y-3">
            {modules.map((m, i) => (
              <div key={m.label}>
                <div className="p-3 rounded-lg border border-border bg-secondary/50">
                  <p className="text-sm font-semibold text-foreground">{m.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{m.desc}</p>
                </div>
                {i < modules.length - 1 && (
                  <div className="flex justify-center py-1">
                    <div className="w-px h-3 bg-primary/30" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Animated flow lines - left side */}
          <svg className="absolute left-0 top-0 w-full h-full pointer-events-none hidden lg:block" style={{ overflow: "visible" }}>
            <line x1="-20" y1="33%" x2="0" y2="33%" stroke="hsl(var(--primary))" strokeWidth="1" strokeDasharray="4 4" className="animate-pulse-glow" opacity="0.4" />
            <line x1="-20" y1="50%" x2="0" y2="50%" stroke="hsl(var(--primary))" strokeWidth="1" strokeDasharray="4 4" className="animate-pulse-glow" opacity="0.4" />
            <line x1="-20" y1="67%" x2="0" y2="67%" stroke="hsl(var(--primary))" strokeWidth="1" strokeDasharray="4 4" className="animate-pulse-glow" opacity="0.4" />
            {/* Right side */}
            <line x1="100%" y1="33%" x2="calc(100% + 20px)" y2="33%" stroke="hsl(var(--success))" strokeWidth="1" strokeDasharray="4 4" className="animate-pulse-glow" opacity="0.4" />
            <line x1="100%" y1="50%" x2="calc(100% + 20px)" y2="50%" stroke="hsl(var(--warning))" strokeWidth="1" strokeDasharray="4 4" className="animate-pulse-glow" opacity="0.4" />
            <line x1="100%" y1="67%" x2="calc(100% + 20px)" y2="67%" stroke="hsl(var(--destructive))" strokeWidth="1" strokeDasharray="4 4" className="animate-pulse-glow" opacity="0.4" />
          </svg>
        </div>

        {/* Column 3: Outcomes */}
        <div className="space-y-3 flex flex-col justify-center">
          <p className="text-[10px] font-mono font-bold tracking-[0.2em] text-muted-foreground text-center mb-2">OUTCOMES</p>
          {outcomes.map((o) => (
            <div key={o.label} className={`p-4 rounded-lg border ${o.borderColor} ${o.bgColor} flex items-center gap-3`}>
              <o.icon className={`h-4 w-4 ${o.color}`} />
              <span className={`text-xs font-medium ${o.color}`}>{o.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Trust Score Visual ─────────────────────────────────────────

function AgentScorecard() {
  const events = [
    { label: "+2 Change approved", color: "text-success" },
    { label: "+2 Change approved", color: "text-success" },
    { label: "+5 7-day clean streak bonus", color: "text-success" },
    { label: "-3 Policy warning: missing tag", color: "text-warning" },
  ];

  return (
    <div className="rounded-xl border border-border bg-card/50 p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-mono text-muted-foreground">AGENT</p>
          <p className="text-sm font-semibold text-foreground mt-1">infra-agent-prod</p>
        </div>
        <span className="text-xs font-mono px-2 py-1 rounded-full bg-success/10 text-success border border-success/20">Trusted</span>
      </div>
      <div className="flex items-center justify-center relative">
        <TrustScoreGauge score={87} size={120} />
      </div>
      {/* Mini trend */}
      <div className="h-12 flex items-end gap-1 justify-center">
        {[62, 65, 68, 70, 72, 75, 78, 80, 82, 84, 85, 87].map((v, i) => (
          <div key={i} className="w-2 bg-success/40 rounded-t transition-all" style={{ height: `${(v / 100) * 100}%` }} />
        ))}
      </div>
      <p className="text-[10px] font-mono text-muted-foreground text-center">30-DAY TRUST TREND</p>
      <div className="space-y-2 border-t border-border pt-4">
        <p className="text-[10px] font-mono text-muted-foreground">RECENT EVENTS</p>
        {events.map((e, i) => (
          <div key={i} className={`text-xs font-mono ${e.color}`}>{e.label}</div>
        ))}
      </div>
    </div>
  );
}

// ── Reasoning Trace Visual ─────────────────────────────────────

function ReasoningTraceVisual() {
  const steps = [
    { label: "Intent Received", detail: "Provision production RDS", dotColor: "bg-primary", time: "14:23:12" },
    { label: "Policies Evaluated", detail: "14 policies in 1.2s", dotColor: "bg-info", time: "14:23:13" },
    { label: "Violation Detected", detail: "No Public Access — FAIL", dotColor: "bg-destructive", time: "14:23:13" },
    { label: "Decision: Blocked", detail: "Escalated to @platform-lead", dotColor: "bg-destructive", time: "14:23:13" },
    { label: "Reviewed & Remediated", detail: "Config updated, re-evaluated, approved", dotColor: "bg-success", time: "14:24:47" },
  ];

  return (
    <div className="rounded-xl border border-border bg-card/50 p-6">
      <p className="text-xs font-mono text-muted-foreground mb-4">REASONING TRACE — CR-0847</p>
      <div className="space-y-0">
        {steps.map((s, i) => (
          <div key={i} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={`h-3 w-3 rounded-full ${s.dotColor} shrink-0 mt-1`} />
              {i < steps.length - 1 && <div className="w-px flex-1 min-h-[32px] bg-border" />}
            </div>
            <div className="pb-5">
              <p className="text-sm font-medium text-foreground">{s.label}</p>
              <p className="text-xs text-muted-foreground">{s.detail}</p>
              <p className="text-[10px] font-mono text-muted-foreground mt-0.5">{s.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Code Block Visual ──────────────────────────────────────────

function JsonVisual({ label, status, data }: { label: string; status?: { color: string; text: string }; data: string }) {
  return (
    <div className="rounded-lg border border-border bg-secondary/50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border">
        <span className="text-[10px] font-mono font-bold tracking-[0.15em] text-muted-foreground">{label}</span>
        {status && <span className={`text-[10px] font-mono font-bold ${status.color}`}>{status.text}</span>}
      </div>
      <pre className="p-4 text-xs font-mono text-muted-foreground overflow-x-auto leading-relaxed">{data}</pre>
    </div>
  );
}

// ── Policy Create Visual ───────────────────────────────────────

function PolicyCreateVisual() {
  return (
    <div className="rounded-xl border border-border bg-card/50 p-6 space-y-4">
      <p className="text-xs font-mono text-muted-foreground">CREATE WITH AI</p>
      <div className="p-4 rounded-lg bg-secondary border border-border">
        <p className="text-sm italic text-foreground leading-relaxed">
          "All production databases must be encrypted at rest and have automated backups enabled"
        </p>
      </div>
      <div className="flex items-center gap-2 text-xs text-primary font-mono">
        <ArrowRight className="h-3 w-3" /> Generated Policy
      </div>
      <div className="rounded-lg border border-border bg-secondary/50 p-4 space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground">name:</span>
          <span className="text-xs font-mono text-foreground">Enforce RDS Encryption & Backups</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/20">safety</span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/20">critical</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground">resource:</span>
          <span className="text-xs font-mono text-foreground">rds_instance</span>
        </div>
        <pre className="text-xs font-mono text-muted-foreground mt-2">{`rule: encrypted=true AND backups=true`}</pre>
      </div>
      <Button size="sm" variant="outline" className="w-full text-xs">Save Policy</Button>
    </div>
  );
}

// ── Feature Bullet ─────────────────────────────────────────────

function FeatureBullet({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3 py-2 border-l-2 border-primary/30 pl-4">
      <span className="text-sm text-muted-foreground leading-relaxed">{text}</span>
    </div>
  );
}

// ── Integration Card ───────────────────────────────────────────

function IntegrationCard({ name, desc, letter, brandColor }: { name: string; desc: string; letter: string; brandColor: string }) {
  return (
    <div className="p-5 rounded-xl border border-border bg-card/50 hover:border-primary/20 transition-colors group">
      <div
        className="h-10 w-10 rounded-lg flex items-center justify-center text-sm font-bold mb-4"
        style={{ background: `${brandColor}15`, color: brandColor }}
      >
        {letter}
      </div>
      <p className="text-sm font-semibold text-foreground">{name}</p>
      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{desc}</p>
    </div>
  );
}

// ── Main Product Page ──────────────────────────────────────────

export default function Product() {
  const navigate = useNavigate();

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* ═══ NAV ═══ */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
              <Shield className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold tracking-tight">IntentOS</span>
          </a>
          <div className="hidden md:flex items-center gap-8">
            <a href="/product" className="text-sm text-foreground font-medium transition-colors">Product</a>
            <a href="/use-cases" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Use Cases</a>
            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Docs</a>
            <a href="/pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
            <Button size="sm" onClick={() => navigate("/auth")}>
              Sign In <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </Button>
          </div>
          <Button size="sm" className="md:hidden" onClick={() => navigate("/auth")}>Sign In</Button>
        </div>
      </nav>

      {/* ═══ SECTION 1: HERO ═══ */}
      <section className="relative pt-32 pb-24 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] rounded-full bg-primary/5 blur-[120px]" />

        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <FadeIn>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight">
              The governance layer your AI agents are{" "}
              <em className="not-italic bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">missing</em>.
            </h1>
          </FadeIn>

          <FadeIn delay={100}>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto mt-8">
              IntentOS is a centralized operating system for enterprise intent. It translates human governance into
              machine-enforceable rules, evaluates every autonomous action before execution, and generates
              compliance-grade audit trails — automatically.
            </p>
          </FadeIn>

          {/* Mini badges */}
          <FadeIn delay={200}>
            <div className="flex flex-wrap justify-center gap-3 mt-10">
              {[
                { label: "POLICY ENGINE", icon: Shield, anchor: "policy-registry" },
                { label: "AGENT GATEWAY", icon: Lock, anchor: "agent-gateway" },
                { label: "REASONING LEDGER", icon: FileText, anchor: "reasoning-ledger" },
                { label: "TRUST SCORING", icon: TrendingUp, anchor: "trust-scoring" },
              ].map(b => (
                <button
                  key={b.label}
                  onClick={() => scrollTo(b.anchor)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-card/50 hover:border-primary/30 transition-colors group"
                >
                  <b.icon className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                  <span className="text-[10px] font-mono font-bold tracking-[0.15em] text-muted-foreground group-hover:text-foreground transition-colors">{b.label}</span>
                </button>
              ))}
            </div>
          </FadeIn>

          {/* CTAs */}
          <FadeIn delay={300}>
            <div className="flex flex-wrap justify-center gap-3 mt-10">
              <Button size="lg" onClick={() => navigate("/auth")} className="gap-2 glow-primary">
                Request Access <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" className="gap-2" onClick={() => navigate("/docs")}>
                Read the Docs <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══ SECTION 2: PLATFORM ARCHITECTURE ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-6xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-6">PLATFORM OVERVIEW</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-2xl">
              One layer between intent and infrastructure
            </h2>
          </FadeIn>

          <FadeIn delay={200}>
            <div className="mt-16">
              <ArchitectureDiagram />
            </div>
          </FadeIn>

          <FadeIn delay={300}>
            <p className="text-muted-foreground mt-12 max-w-2xl leading-relaxed">
              Every infrastructure change — whether initiated by a human, an AI agent, or an automated pipeline
              — passes through the same governance layer. No exceptions. No bypass.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* ═══ SECTION 3: CORE MODULES ═══ */}
      <section className="border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6 pt-24">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-muted-foreground mb-6">CORE MODULES</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight">Four systems working as one</h2>
          </FadeIn>
        </div>

        {/* Module 1: Policy Registry */}
        <div id="policy-registry" className="py-24 border-t border-border/50 mt-16">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
            <FadeIn>
              <div className="space-y-6">
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-primary">01 — POLICY REGISTRY</p>
                <h3 className="text-2xl sm:text-3xl font-bold leading-tight">
                  Write governance in English.{" "}
                  <em className="not-italic text-primary">Enforce it everywhere.</em>
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  Traditional policy-as-code tools force engineers to learn proprietary DSLs. IntentOS lets you
                  describe policies in natural language — "No database should be publicly accessible unless tagged
                  as public-api" — and translates them into enforceable rules automatically. Ship with 15+ pre-built
                  templates for SOC2, HIPAA, and cloud security hygiene. Scope policies to specific environments,
                  teams, and resource types.
                </p>
                <div className="space-y-1 pt-2">
                  <FeatureBullet text="Natural language to structured rule via LLM" />
                  <FeatureBullet text="15+ pre-built compliance templates" />
                  <FeatureBullet text="Environment-scoped enforcement" />
                  <FeatureBullet text="Automatic conflict detection across policies" />
                </div>
              </div>
            </FadeIn>
            <FadeIn delay={200}>
              <PolicyCreateVisual />
            </FadeIn>
          </div>
        </div>

        {/* Module 2: Agent Gateway (swapped) */}
        <div id="agent-gateway" className="py-24 border-t border-border/50">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
            <FadeIn className="order-2 lg:order-1">
              <div className="space-y-4">
                <JsonVisual
                  label="REQUEST"
                  data={`{
  "agent": "infra-agent-prod",
  "action": "provision_rds",
  "environment": "production",
  "config": {
    "encrypted": true,
    "public": false
  }
}`}
                />
                <JsonVisual
                  label="RESPONSE"
                  status={{ color: "text-success", text: "200 OK" }}
                  data={`{
  "status": "auto_approved",
  "risk": "low",
  "policies_evaluated": 14,
  "policies_passed": 14,
  "trace_id": "tr-0847-a3f2"
}`}
                />
              </div>
            </FadeIn>
            <FadeIn delay={200} className="order-1 lg:order-2">
              <div className="space-y-6">
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-info">02 — AGENT GATEWAY</p>
                <h3 className="text-2xl sm:text-3xl font-bold leading-tight">
                  Every agent. Every action.{" "}
                  <em className="not-italic text-info">Evaluated in under 2 seconds.</em>
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  AI agents submit proposed infrastructure changes via a REST API. The Gateway authenticates the
                  agent, validates authorization, evaluates the change against every applicable policy, classifies
                  risk, and routes the decision — all before anything touches your infrastructure. Agents earn
                  trust over time through a dynamic scoring system that tightens or relaxes oversight based on behavior.
                </p>
                <div className="space-y-1 pt-2">
                  <FeatureBullet text="REST API with full auth and RBAC" />
                  <FeatureBullet text="Dynamic trust scoring (0-100) per agent" />
                  <FeatureBullet text="Automatic risk escalation for new or restricted agents" />
                  <FeatureBullet text="Real-time performance tracking per agent" />
                </div>
              </div>
            </FadeIn>
          </div>
        </div>

        {/* Module 3: Reasoning Ledger */}
        <div id="reasoning-ledger" className="py-24 border-t border-border/50">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
            <FadeIn>
              <div className="space-y-6">
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-success">03 — REASONING LEDGER</p>
                <h3 className="text-2xl sm:text-3xl font-bold leading-tight">
                  The audit trail that makes compliance teams{" "}
                  <em className="not-italic text-success">weep with joy.</em>
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  Every decision — approve, block, or escalate — generates an immutable reasoning trace. What was
                  requested. Which policies were evaluated. Why each passed or failed. Who reviewed it. When it was
                  executed. Exportable as JSON for your SIEM, formatted as PDF for your auditor, visible in
                  real-time on your dashboard.
                </p>
                <div className="space-y-1 pt-2">
                  <FeatureBullet text="Immutable, append-only audit log" />
                  <FeatureBullet text="Full reasoning trace for every decision" />
                  <FeatureBullet text="One-click SOC2 and ISO 27001 report generation" />
                  <FeatureBullet text="SIEM-ready export (JSON, webhook)" />
                </div>
              </div>
            </FadeIn>
            <FadeIn delay={200}>
              <ReasoningTraceVisual />
            </FadeIn>
          </div>
        </div>

        {/* Module 4: Trust Scoring (swapped) */}
        <div id="trust-scoring" className="py-24 border-t border-border/50">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
            <FadeIn className="order-2 lg:order-1">
              <AgentScorecard />
            </FadeIn>
            <FadeIn delay={200} className="order-1 lg:order-2">
              <div className="space-y-6">
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-warning">04 — TRUST SCORING</p>
                <h3 className="text-2xl sm:text-3xl font-bold leading-tight">
                  Agents earn autonomy.{" "}
                  <em className="not-italic text-warning">They don't just get it.</em>
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  Every agent starts with a trust score of 50. Clean compliance history increases the score,
                  policy violations decrease it. High-trust agents get wider auto-approval authority. Low-trust
                  agents get restricted and require human review for everything. The system adapts automatically
                  — no manual configuration required.
                </p>
                <div className="space-y-1 pt-2">
                  <FeatureBullet text="Dynamic 0-100 trust scoring per agent" />
                  <FeatureBullet text="Automatic trust level adjustment" />
                  <FeatureBullet text="Behavioral trend detection and alerting" />
                  <FeatureBullet text="Manual override with full audit trail" />
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ═══ SECTION 4: INTEGRATIONS ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-muted-foreground mb-6">INTEGRATIONS</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
              Plugs into the stack you already run
            </h2>
          </FadeIn>

          <FadeIn delay={200}>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-16">
              <IntegrationCard name="Terraform" desc="Evaluate Terraform plans before apply" letter="T" brandColor="#7B42BC" />
              <IntegrationCard name="AWS" desc="Native support for all AWS resource types" letter="A" brandColor="#FF9900" />
              <IntegrationCard name="Pulumi" desc="Policy evaluation for Pulumi programs" letter="P" brandColor="#8A3391" />
              <IntegrationCard name="GitHub Actions" desc="Trigger evaluations from CI workflows" letter="G" brandColor="#FFFFFF" />
              <IntegrationCard name="Slack" desc="Approval notifications and escalations" letter="S" brandColor="#4A154B" />
              <IntegrationCard name="PagerDuty" desc="Route alerts to on-call reviewers" letter="P" brandColor="#06AC38" />
              <IntegrationCard name="Datadog" desc="Forward metrics and trace data" letter="D" brandColor="#632CA6" />
              <IntegrationCard name="Splunk" desc="SIEM integration for audit events" letter="S" brandColor="#65A637" />
            </div>
          </FadeIn>

          <FadeIn delay={300}>
            <p className="text-muted-foreground mt-8">
              Don't see your stack? IntentOS exposes a REST API and outbound webhooks. Integrate with anything.{" "}
              <a href="/docs" className="text-primary hover:underline font-medium">View API Docs →</a>
            </p>
          </FadeIn>
        </div>
      </section>

      {/* ═══ SECTION 5: SECURITY & COMPLIANCE ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <div className="rounded-xl border border-primary/20 bg-card/30 p-8 sm:p-12 shadow-[0_0_40px_-10px_hsl(var(--primary)/0.15)]">
              <h2 className="text-2xl sm:text-3xl font-bold leading-tight text-center mb-12">
                Built for enterprises that can't afford to guess.
              </h2>
              <div className="grid sm:grid-cols-3 gap-8">
                {[
                  {
                    title: "SOC2 Type II",
                    desc: "Governance artifacts generated automatically for every auditable action.",
                    icon: Shield,
                  },
                  {
                    title: "Immutable Audit Log",
                    desc: "Append-only storage. No edits. No deletes. Every action traceable to an actor and timestamp.",
                    icon: FileText,
                  },
                  {
                    title: "Zero Trust Architecture",
                    desc: "Agent authentication, environment-scoped authorization, and least-privilege enforcement by default.",
                    icon: Lock,
                  },
                ].map((item) => (
                  <div key={item.title} className="text-center space-y-4">
                    <div className="flex justify-center">
                      <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                        <item.icon className="h-5 w-5 text-primary" />
                      </div>
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══ SECTION 6: CTA ═══ */}
      <section className="py-24 border-t border-border/50 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full bg-primary/5 blur-[100px]" />
        <div className="relative max-w-3xl mx-auto px-6 text-center">
          <FadeIn>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
              See IntentOS{" "}
              <span className="bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">in action</span>.
            </h2>
          </FadeIn>
          <FadeIn delay={100}>
            <p className="text-muted-foreground mt-6 max-w-lg mx-auto leading-relaxed">
              Request access to a live demo environment. No slides. No sales pitch. Just the product.
            </p>
          </FadeIn>
          <FadeIn delay={200}>
            <div className="flex flex-wrap justify-center gap-4 mt-10">
              <Button size="lg" onClick={() => navigate("/auth")} className="gap-2 glow-primary">
                Request Access <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" className="gap-2">
                Talk to Engineering <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══ FOOTER ═══ */}
      <footer className="border-t border-border/50 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4">
          <a href="/" className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-primary">
              <Shield className="h-3 w-3 text-primary-foreground" />
            </div>
            <span className="text-sm font-bold">IntentOS</span>
          </a>
          <div className="flex items-center gap-6">
            {[
              { label: "Privacy", path: "/privacy" },
              { label: "Terms", path: "/terms" },
              { label: "Security", path: "/security" },
              { label: "Status", path: "#" },
            ].map(item => (
              <a key={item.label} href={item.path} className="text-xs text-muted-foreground hover:text-foreground transition-colors">{item.label}</a>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">© 2026</p>
        </div>
      </footer>
    </div>
  );
}
