import { useState, useEffect, useRef, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield, ArrowRight, Lock, FileText, TrendingUp, Terminal, Bot, GitBranch,
  CheckCircle, AlertTriangle, XCircle, ChevronRight, Zap, Eye, Database,
  Server, Cloud, MessageSquare, Bell, BarChart3, Search, BookOpen, Users,
  Award, Sparkles, Layers, Network, GraduationCap, Palette, Brain
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TrustScoreGauge } from "@/components/TrustScoreGauge";
import { MarketingNav } from "@/components/marketing/MarketingNav";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { RequestAccessModal } from "@/components/marketing/RequestAccessModal";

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

// ── Pillar Divider ─────────────────────────────────────────────

function PillarDivider({ label, icon: Icon, color }: { label: string; icon: React.ElementType; color: string }) {
  return (
    <div className="flex items-center gap-4 py-12">
      <div className="flex-1 h-px bg-border" />
      <div className={`flex items-center gap-2 px-5 py-2.5 rounded-full border border-border bg-card/80`}>
        <Icon className={`h-4 w-4 ${color}`} />
        <span className={`text-xs font-mono font-bold tracking-[0.2em] ${color}`}>{label}</span>
      </div>
      <div className="flex-1 h-px bg-border" />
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
        <pre className="text-xs font-mono text-muted-foreground mt-2">{`rule: encrypted=true AND backups=true`}</pre>
      </div>
      <Button size="sm" variant="outline" className="w-full text-xs">Save Policy</Button>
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

// ── SCL Compiler Visual ────────────────────────────────────────

function SCLVisual() {
  return (
    <div className="rounded-xl border border-border bg-card/50 p-6 space-y-4">
      <p className="text-xs font-mono text-muted-foreground">SOFT-CONSTRAINT LANGUAGE</p>
      <div className="p-4 rounded-lg bg-secondary border border-border">
        <p className="text-sm italic text-foreground leading-relaxed">
          "On our team, we never push to production on Fridays."
        </p>
      </div>
      <div className="flex items-center gap-2 text-xs text-accent-foreground font-mono">
        <ArrowRight className="h-3 w-3 text-accent-foreground" /> Compiled Constraint
      </div>
      <pre className="p-4 rounded-lg border border-border bg-secondary/50 text-xs font-mono text-muted-foreground leading-relaxed overflow-x-auto">{`{
  "action": "block",
  "enforcement": "soft",
  "temporal": { "day_of_week": ["friday"] },
  "environment_filter": ["production"],
  "escalation": "warn_and_require_override"
}`}</pre>
      <div className="flex gap-2">
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-warning/10 text-warning border border-warning/20">soft constraint</span>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-info/10 text-info border border-info/20">temporal</span>
      </div>
    </div>
  );
}

// ── Skill Tier Visual ──────────────────────────────────────────

function SkillTierVisual() {
  const tiers = [
    {
      tier: "TIER 1 — ORG DNA",
      color: "border-destructive/30 bg-destructive/5",
      labelColor: "text-destructive",
      skills: ["Brand Voice Standards", "Legal Compliance", "Data Classification"],
      desc: "Universal. Auto-injected. Cannot be overridden.",
    },
    {
      tier: "TIER 2 — TEAM PLAYBOOK",
      color: "border-warning/30 bg-warning/5",
      labelColor: "text-warning",
      skills: ["Engineering PR Process", "Support Tone Guidelines", "Deploy Methodology"],
      desc: "Department-scoped. RBAC-controlled.",
    },
    {
      tier: "TIER 3 — PERSONAL EDGE",
      color: "border-info/30 bg-info/5",
      labelColor: "text-info",
      skills: ["My Meeting Summaries", "Personal Code Style", "Draft Preferences"],
      desc: "Individual sandbox. Private & sovereign.",
    },
  ];

  return (
    <div className="rounded-xl border border-border bg-card/50 p-6 space-y-4">
      <p className="text-xs font-mono text-muted-foreground">SKILL GOVERNANCE HIERARCHY</p>
      {tiers.map((t) => (
        <div key={t.tier} className={`p-4 rounded-lg border ${t.color}`}>
          <p className={`text-[10px] font-mono font-bold tracking-[0.15em] ${t.labelColor} mb-2`}>{t.tier}</p>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {t.skills.map((s) => (
              <span key={s} className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-background/50 text-foreground border border-border">{s}</span>
            ))}
          </div>
          <p className="text-[10px] text-muted-foreground">{t.desc}</p>
        </div>
      ))}
    </div>
  );
}

// ── Seniority Routing Visual ───────────────────────────────────

function SeniorityRoutingVisual() {
  const scenarios = [
    { requester: "VP of Product", seniority: "executive", result: "Auto-approved", resultColor: "text-success", badge: "bg-success/10 border-success/20 text-success" },
    { requester: "Senior Engineer", seniority: "senior", result: "1 approval required", resultColor: "text-warning", badge: "bg-warning/10 border-warning/20 text-warning" },
    { requester: "Intern", seniority: "intern", result: "Blocked — requires manager", resultColor: "text-destructive", badge: "bg-destructive/10 border-destructive/20 text-destructive" },
  ];

  return (
    <div className="rounded-xl border border-border bg-card/50 p-6 space-y-4">
      <p className="text-xs font-mono text-muted-foreground">SOCIAL GRAPH — CONTEXT-AWARE ROUTING</p>
      <div className="p-3 rounded-lg bg-secondary border border-border">
        <p className="text-xs font-mono text-muted-foreground">ACTION</p>
        <p className="text-sm font-medium text-foreground mt-1">Deploy to staging</p>
      </div>
      <p className="text-[10px] font-mono text-muted-foreground">SAME ACTION, DIFFERENT REQUESTER →</p>
      <div className="space-y-2">
        {scenarios.map((s) => (
          <div key={s.requester} className="flex items-center justify-between p-3 rounded-lg border border-border bg-secondary/30">
            <div>
              <p className="text-xs font-medium text-foreground">{s.requester}</p>
              <p className="text-[10px] font-mono text-muted-foreground">{s.seniority}</p>
            </div>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${s.badge}`}>{s.result}</span>
          </div>
        ))}
      </div>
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

// ── Architecture Diagram ───────────────────────────────────────

function ArchitectureDiagram() {
  const sources = [
    { label: "Platform Engineer", icon: Terminal },
    { label: "AI Agent (API)", icon: Bot },
    { label: "CI/CD Pipeline", icon: GitBranch },
  ];

  const leftModules = [
    { label: "Policy Engine", desc: "Evaluates against constitutional hierarchy" },
    { label: "Environment Scoping", desc: "Context-aware authorization" },
    { label: "Budget Guardrails", desc: "Cost controls per agent" },
  ];

  const rightModules = [
    { label: "Skill Certification", desc: "Validates agent capabilities" },
    { label: "SCL Compiler", desc: "Soft constraints from natural language" },
    { label: "Social Graph", desc: "Seniority-aware routing" },
  ];

  const outcomes = [
    { label: "Auto-Approved", icon: CheckCircle, color: "text-success", borderColor: "border-success/30", bgColor: "bg-success/5" },
    { label: "Escalated for Review", icon: AlertTriangle, color: "text-warning", borderColor: "border-warning/30", bgColor: "bg-warning/5" },
    { label: "Blocked", icon: XCircle, color: "text-destructive", borderColor: "border-destructive/30", bgColor: "bg-destructive/5" },
  ];

  return (
    <div className="relative">
      <div className="grid lg:grid-cols-[200px_1fr_200px] gap-6 lg:gap-4 items-stretch">
        {/* Column 1: Sources */}
        <div className="space-y-3 flex flex-col justify-center">
          <p className="text-[10px] font-mono font-bold tracking-[0.2em] text-muted-foreground text-center mb-2">INTENT SOURCES</p>
          {sources.map((s) => (
            <div key={s.label} className="group p-4 rounded-lg border border-border bg-card/50 hover:border-primary/40 hover:shadow-[0_0_20px_-6px_hsl(var(--primary)/0.3)] transition-all duration-300 flex items-center gap-3">
              <s.icon className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="text-xs font-medium text-foreground">{s.label}</span>
            </div>
          ))}
        </div>

        {/* Column 2: Governance OS Core */}
        <div className="relative rounded-xl border border-primary/20 bg-card/30 p-6 shadow-[0_0_40px_-10px_hsl(var(--primary)/0.15)]">
          <div className="flex items-center gap-2 mb-6">
            <Shield className="h-4 w-4 text-primary" />
            <span className="text-xs font-mono font-bold tracking-[0.15em] text-primary">NZUBE GOVERNANCE OS</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] font-mono font-bold tracking-[0.15em] text-muted-foreground mb-2">PERMISSIONS</p>
              {leftModules.map((m) => (
                <div key={m.label} className="p-3 rounded-lg border border-border bg-secondary/50 mb-2">
                  <p className="text-sm font-semibold text-foreground">{m.label}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{m.desc}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="text-[10px] font-mono font-bold tracking-[0.15em] text-muted-foreground mb-2">CULTURE</p>
              {rightModules.map((m) => (
                <div key={m.label} className="p-3 rounded-lg border border-border bg-secondary/50 mb-2">
                  <p className="text-sm font-semibold text-foreground">{m.label}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{m.desc}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 p-2 rounded-lg border border-primary/10 bg-primary/5 text-center">
            <p className="text-[10px] font-mono text-primary tracking-wider">SHARED: SOVEREIGN IDENTITY · REASONING LEDGER · AUDIT</p>
          </div>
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

// ── Main Product Page ──────────────────────────────────────────

export default function Product() {
  const navigate = useNavigate();
  const [ctaOpen, setCtaOpen] = useState(false);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <MarketingNav />
      <RequestAccessModal open={ctaOpen} onOpenChange={setCtaOpen} />

      {/* ═══ HERO ═══ */}
      <section className="relative pt-32 pb-24 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] rounded-full bg-primary/5 blur-[120px]" />

        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <FadeIn>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight">
              The same accountability for{" "}
              <em className="not-italic bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">every actor</em>{" "}
              in your{" "}
              <em className="not-italic bg-gradient-to-r from-info to-success bg-clip-text text-transparent">workforce</em>.
            </h1>
          </FadeIn>

          <FadeIn delay={100}>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto mt-8">
              Humans follow policies, escalation paths, and cultural norms. Your agents should too.
              Nzube gives you <strong className="text-foreground">Permissions</strong> to enforce shared authorization
              and <strong className="text-foreground">Culture</strong> to encode shared ways of working. Every decision
              is traceable, every action is governed.
            </p>
          </FadeIn>

          {/* Dual-pillar badges */}
          <FadeIn delay={200}>
            <div className="flex flex-wrap justify-center gap-3 mt-10">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-primary/20 bg-primary/5">
                <Shield className="h-3.5 w-3.5 text-primary" />
                <span className="text-[10px] font-mono font-bold tracking-[0.15em] text-primary">PERMISSIONS</span>
              </div>
              {[
                { label: "POLICY MESH", anchor: "policy-mesh" },
                { label: "AGENT GATEWAY", anchor: "agent-gateway" },
                { label: "TRUST SCORING", anchor: "trust-scoring" },
              ].map(b => (
                <button key={b.label} onClick={() => scrollTo(b.anchor)} className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-border bg-card/50 hover:border-primary/30 transition-colors">
                  <span className="text-[10px] font-mono tracking-[0.1em] text-muted-foreground hover:text-foreground transition-colors">{b.label}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap justify-center gap-3 mt-3">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-info/20 bg-info/5">
                <BookOpen className="h-3.5 w-3.5 text-info" />
                <span className="text-[10px] font-mono font-bold tracking-[0.15em] text-info">CULTURE</span>
              </div>
              {[
                { label: "SKILL CERTIFICATION", anchor: "skill-certification" },
                { label: "SCL COMPILER", anchor: "scl-compiler" },
                { label: "SOCIAL GRAPH", anchor: "social-graph" },
              ].map(b => (
                <button key={b.label} onClick={() => scrollTo(b.anchor)} className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-border bg-card/50 hover:border-info/30 transition-colors">
                  <span className="text-[10px] font-mono tracking-[0.1em] text-muted-foreground hover:text-foreground transition-colors">{b.label}</span>
                </button>
              ))}
            </div>
          </FadeIn>

          <FadeIn delay={300}>
            <div className="flex flex-wrap justify-center gap-3 mt-10">
              <Button size="lg" onClick={() => setCtaOpen(true)} className="gap-2 glow-primary">
                Request Early Access <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" className="gap-2" onClick={() => navigate("/sandbox")}>
                Try the Sandbox <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══ ARCHITECTURE ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-6xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-6">PLATFORM OVERVIEW</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-2xl">
              Unified governance for the hybrid workforce.
            </h2>
            <p className="text-muted-foreground mt-4 max-w-2xl leading-relaxed">
              Every action — whether from an AI agent, a human, or a CI/CD pipeline — passes through the same
              governance layer. Same rules. Same visibility. Same audit trail.
            </p>
          </FadeIn>
          <FadeIn delay={200}>
            <div className="mt-16">
              <ArchitectureDiagram />
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══ PILLAR 1: PERMISSIONS ═══ */}
      <section className="border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6 pt-24">
          <PillarDivider label="PERMISSIONS — THE GUARDRAILS" icon={Shield} color="text-primary" />
          <FadeIn>
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
                Shared authorization for{" "}
                <em className="not-italic text-primary">every actor</em>
              </h2>
              <p className="text-muted-foreground mt-4 leading-relaxed">
                The same policies, environment boundaries, budget controls, and trust scoring
                apply to agents and humans alike. One standard. No exceptions.
              </p>
            </div>
          </FadeIn>
        </div>

        {/* Module: Policy Mesh */}
        <div id="policy-mesh" className="py-24 border-t border-border/50 mt-16">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
            <FadeIn>
              <div className="space-y-6">
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-primary">01 — POLICY MESH</p>
                <h3 className="text-2xl sm:text-3xl font-bold leading-tight">
                  Hierarchical governance that{" "}
                  <em className="not-italic text-primary">inherits and adapts.</em>
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  Traditional policy-as-code tools force flat, duplicated rules across environments. Nzube's Policy Mesh
                  introduces hierarchical inheritance: global safety policies propagate to every child environment automatically.
                  Compliance rules can be tightened locally but never loosened. Culture policies can be freely overridden.
                </p>
                <div className="space-y-1 pt-2">
                  <FeatureBullet text="Parent → child environment inheritance with conflict resolution" />
                  <FeatureBullet text="Safety: Global always wins · Compliance: Tighten only · Culture: Local overrides" />
                  <FeatureBullet text="Natural language to structured rule via LLM" />
                  <FeatureBullet text="23+ pre-built Day-Zero governance packs" />
                </div>
              </div>
            </FadeIn>
            <FadeIn delay={200}>
              <PolicyCreateVisual />
            </FadeIn>
          </div>
        </div>

        {/* Module: Agent Gateway */}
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
                  AI agents submit proposed changes via a REST API. The Gateway authenticates,
                  validates authorization, evaluates against every applicable policy, classifies
                  risk, and routes the decision — all before anything touches your infrastructure.
                </p>
                <div className="space-y-1 pt-2">
                  <FeatureBullet text="REST API with full auth and RBAC" />
                  <FeatureBullet text="Environment-scoped authorization" />
                  <FeatureBullet text="Budget guardrails with per-agent cost limits" />
                  <FeatureBullet text="Automatic risk escalation for new or restricted agents" />
                </div>
              </div>
            </FadeIn>
          </div>
        </div>

        {/* Module: Trust Scoring */}
        <div id="trust-scoring" className="py-24 border-t border-border/50">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
            <FadeIn>
              <div className="space-y-6">
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-warning">03 — TRUST SCORING</p>
                <h3 className="text-2xl sm:text-3xl font-bold leading-tight">
                  Agents earn autonomy.{" "}
                  <em className="not-italic text-warning">They don't just get it.</em>
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  Every agent starts with a trust score of 50. Clean compliance history increases the score,
                  policy violations decrease it. High-trust agents get wider auto-approval authority. Low-trust
                  agents require human review for everything. The system adapts automatically.
                </p>
                <div className="space-y-1 pt-2">
                  <FeatureBullet text="Dynamic 0-100 trust scoring per agent" />
                  <FeatureBullet text="Automatic trust level adjustment (new → trusted → restricted)" />
                  <FeatureBullet text="Behavioral trend detection and alerting" />
                  <FeatureBullet text="Manual override with full audit trail" />
                </div>
              </div>
            </FadeIn>
            <FadeIn delay={200}>
              <AgentScorecard />
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ═══ PILLAR 2: CULTURE ═══ */}
      <section className="border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6 pt-24">
          <PillarDivider label="CULTURE — THE PLAYBOOK" icon={BookOpen} color="text-info" />
          <FadeIn>
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
                A shared playbook for{" "}
                <em className="not-italic text-info">how work gets done</em>
              </h2>
              <p className="text-muted-foreground mt-4 leading-relaxed">
                Authorization alone isn't enough. When any actor <em>can</em> act, they should act the way your
                organization expects — following the same brand voice, methodology, and cultural norms.
              </p>
            </div>
          </FadeIn>
        </div>

        {/* Module: Skill Certification */}
        <div id="skill-certification" className="py-24 border-t border-border/50 mt-16">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
            <FadeIn className="order-2 lg:order-1">
              <SkillTierVisual />
            </FadeIn>
            <FadeIn delay={200} className="order-1 lg:order-2">
              <div className="space-y-6">
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-info">04 — SKILL CERTIFICATION</p>
                <h3 className="text-2xl sm:text-3xl font-bold leading-tight">
                  Three tiers of{" "}
                  <em className="not-italic text-info">permissioned behavior.</em>
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  Skills are the unit of cultural governance. Org-level skills (brand voice, legal compliance)
                  are auto-injected and immutable. Team-level skills encode department methodology. Personal skills
                  give individuals sovereign control. Every agent must be <em>certified</em> before executing any skill.
                </p>
                <div className="space-y-1 pt-2">
                  <FeatureBullet text="Tier 1: Org DNA — universal, immutable, auto-injected" />
                  <FeatureBullet text="Tier 2: Team Playbook — department-scoped with RBAC" />
                  <FeatureBullet text="Tier 3: Personal Edge — individual sovereign sandbox" />
                  <FeatureBullet text="Certification registry validates agent × skill authorization" />
                </div>
              </div>
            </FadeIn>
          </div>
        </div>

        {/* Module: SCL Compiler */}
        <div id="scl-compiler" className="py-24 border-t border-border/50">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
            <FadeIn>
              <div className="space-y-6">
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-success">05 — SOFT-CONSTRAINT LANGUAGE</p>
                <h3 className="text-2xl sm:text-3xl font-bold leading-tight">
                  Your "ways of working",{" "}
                  <em className="not-italic text-success">machine-enforceable.</em>
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  Every team has unwritten rules. "We don't push on Fridays." "Junior devs need sign-off on
                  production changes." SCL turns these cultural norms into soft constraints that are dynamically
                  compiled, scoped to the right teams, and enforced at the governance layer.
                </p>
                <div className="space-y-1 pt-2">
                  <FeatureBullet text="Natural language → structured constraint compilation" />
                  <FeatureBullet text="Temporal, seniority, cost, and environment-aware" />
                  <FeatureBullet text="Soft enforcement: warn-and-override vs. hard block" />
                  <FeatureBullet text="Scoped by department, team, or individual" />
                </div>
              </div>
            </FadeIn>
            <FadeIn delay={200}>
              <SCLVisual />
            </FadeIn>
          </div>
        </div>

        {/* Module: Social Graph */}
        <div id="social-graph" className="py-24 border-t border-border/50">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
            <FadeIn className="order-2 lg:order-1">
              <SeniorityRoutingVisual />
            </FadeIn>
            <FadeIn delay={200} className="order-1 lg:order-2">
              <div className="space-y-6">
                <p className="text-xs font-mono font-bold tracking-[0.15em] text-primary">06 — SOCIAL GRAPH</p>
                <h3 className="text-2xl sm:text-3xl font-bold leading-tight">
                  Context-aware governance that{" "}
                  <em className="not-italic text-primary">knows who's asking.</em>
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  The same action can have different governance paths depending on who requested it.
                  Nzube's Social Graph maps your organizational hierarchy — seniority, departments,
                  reporting lines — and uses it to adapt approval chains, escalation paths, and
                  constraint enforcement dynamically.
                </p>
                <div className="space-y-1 pt-2">
                  <FeatureBullet text="Seniority-aware approval routing" />
                  <FeatureBullet text="Department-scoped constraint enforcement" />
                  <FeatureBullet text="Reporting-line escalation paths" />
                  <FeatureBullet text="Adapts governance without rewriting policies" />
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ═══ SHARED FOUNDATION ═══ */}
      <section className="border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6 pt-24">
          <PillarDivider label="SHARED FOUNDATION" icon={Layers} color="text-foreground" />
          <FadeIn>
            <div className="text-center max-w-2xl mx-auto mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
                Shared visibility across{" "}
                <em className="not-italic bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">every decision</em>
              </h2>
              <p className="text-muted-foreground mt-4 leading-relaxed">
                Every governance decision — by any actor — generates a traceable, tamper-evident record.
                Stakeholders, auditors, and regulators see what happened, who decided, and why.
              </p>
            </div>
          </FadeIn>

          <FadeIn delay={100}>
            <div className="grid md:grid-cols-3 gap-6 pb-24">
              {/* Sovereign Identity */}
              <div className="rounded-xl border border-border bg-card/50 p-6 space-y-4">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Bot className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">Sovereign Identity</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Every agent carries a W3C DID-compliant cryptographic passport. Trust scores, compliance certs,
                  and skill certifications travel with the agent across environments.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-success/10 text-success border border-success/20">W3C DID</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-info/10 text-info border border-info/20">Verifiable Credentials</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">Zero-Knowledge</span>
                </div>
              </div>

              {/* Reasoning Ledger */}
              <div className="rounded-xl border border-border bg-card/50 p-6 space-y-4">
                <div className="h-10 w-10 rounded-lg bg-success/10 flex items-center justify-center">
                  <FileText className="h-5 w-5 text-success" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">Reasoning Ledger</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Every decision generates a tamper-evident Proof of Intent block — SHA-256 hashed,
                  HMAC-signed, with automatic PII redaction. Your auditor's dream.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-success/10 text-success border border-success/20">SHA-256</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-warning/10 text-warning border border-warning/20">PII Redaction</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-info/10 text-info border border-info/20">HMAC-Signed</span>
                </div>
              </div>

              {/* Audit & Compliance */}
              <div className="rounded-xl border border-border bg-card/50 p-6 space-y-4">
                <div className="h-10 w-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <Shield className="h-5 w-5 text-warning" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">Audit & Compliance</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  One-click SOC2 and ISO 27001 report generation. Immutable append-only logs.
                  Export as JSON for your SIEM or PDF for your auditor.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/20">SOC2 Type II</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-info/10 text-info border border-info/20">ISO 27001</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">Immutable</span>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══ INTEGRATIONS ═══ */}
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
              Don't see your stack? Nzube exposes a REST API and outbound webhooks. Integrate with anything.{" "}
              <a href="/docs" className="text-primary hover:underline font-medium">View API Docs →</a>
            </p>
          </FadeIn>
        </div>
      </section>

      {/* ═══ SECURITY & COMPLIANCE ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <div className="rounded-xl border border-primary/20 bg-card/30 p-8 sm:p-12 shadow-[0_0_40px_-10px_hsl(var(--primary)/0.15)]">
              <h2 className="text-2xl sm:text-3xl font-bold leading-tight text-center mb-12">
                Built for organizations where the stakes are high.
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

      {/* ═══ CTA ═══ */}
      <section className="py-24 border-t border-border/50 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full bg-primary/5 blur-[100px]" />
        <div className="relative max-w-3xl mx-auto px-6 text-center">
          <FadeIn>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
              Take control of accountability across your{" "}
              <span className="bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">hybrid workforce</span>.
            </h2>
          </FadeIn>
          <FadeIn delay={100}>
            <p className="text-muted-foreground mt-6 max-w-lg mx-auto leading-relaxed">
              Nzube is in private beta with teams where humans and agents share high-stakes decisions.
              See what unified governance looks like.
            </p>
          </FadeIn>
          <FadeIn delay={200}>
            <div className="flex flex-wrap justify-center gap-4 mt-10">
              <Button size="lg" onClick={() => setCtaOpen(true)} className="gap-2 glow-primary">
                Request Early Access <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" className="gap-2" onClick={() => navigate("/sandbox")}>
                Try the Sandbox <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
