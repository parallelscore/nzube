import { useState, useEffect, useRef, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, ArrowRight, CheckCircle, XCircle, AlertTriangle, ChevronRight, BookOpen, Lock, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarketingNav } from "@/components/marketing/MarketingNav";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { RequestAccessModal } from "@/components/marketing/RequestAccessModal";

// ── Hooks ──────────────────────────────────────────────────────

function useCountUp(end: number, duration = 2000) {
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setStarted(true); },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    let current = 0;
    const step = end / (duration / 16);
    const timer = setInterval(() => {
      current += step;
      if (current >= end) { setCount(end); clearInterval(timer); }
      else setCount(Math.floor(current));
    }, 16);
    return () => clearInterval(timer);
  }, [started, end, duration]);

  return { count, ref };
}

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

// ── Trace Visualization ────────────────────────────────────────

function TraceVisualization() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setStep(s => (s + 1) % 5), 2000);
    return () => clearInterval(timer);
  }, []);

  const steps = [
    { label: "INTENT", desc: "Deploy SOC2-compliant database to prod", color: "hsl(var(--primary))" },
    { label: "PERMISSIONS", desc: "14 policies evaluated — 13 pass, 1 blocked", color: "hsl(var(--destructive))" },
    { label: "CULTURE", desc: "Brand voice ✓ · No-Friday-deploy ✓ · Seniority OK", color: "hsl(var(--info))" },
    { label: "DECISION", desc: "Escalated — requires senior engineer override", color: "hsl(var(--warning))" },
    { label: "TRACE", desc: "Proof of Intent block generated — SHA-256 signed", color: "hsl(var(--success))" },
  ];

  return (
    <div className="space-y-2">
      {steps.map((s, i) => (
        <div
          key={s.label}
          className="px-4 py-3 rounded-md transition-all duration-500"
          style={{
            background: step >= i ? "hsl(var(--accent))" : "transparent",
            borderLeft: `2px solid ${step >= i ? s.color : "hsl(var(--border))"}`,
            opacity: step >= i ? 1 : 0.3,
          }}
        >
          <p className="text-xs font-mono font-bold tracking-wider" style={{ color: s.color }}>{s.label}</p>
          <p className="text-sm text-muted-foreground mt-0.5">{s.desc}</p>
          {step === i && (
            <div className="mt-2 h-0.5 rounded-full animate-pulse" style={{ background: s.color, width: "40%" }} />
          )}
        </div>
      ))}
    </div>
  );
}

// ── Main Landing Page ──────────────────────────────────────────

export default function Landing() {
  const navigate = useNavigate();
  const [activeFeature, setActiveFeature] = useState(0);
  const [ctaOpen, setCtaOpen] = useState(false);

  const stat1 = useCountUp(100, 2000);
  const stat2 = useCountUp(75, 2000);
  const stat3 = useCountUp(94, 2000);

  const features = [
    {
      tag: "PERMISSIONS",
      icon: Shield,
      tagColor: "text-primary",
      title: "Lock down what agents can touch",
      desc: "Policy Mesh enforces hierarchical rules across every environment. Budget guardrails cap spend per agent. Approval chains route high-risk changes to the right humans. Trust scoring adapts oversight dynamically based on agent behavior.",
    },
    {
      tag: "CULTURE",
      icon: BookOpen,
      tagColor: "text-info",
      title: "Encode your team's DNA into every action",
      desc: "Skill Certification gates agent capabilities across three tiers: Org DNA (brand voice, legal), Team Playbook (department methodology), and Personal Edge (individual workflows). SCL compiles your unwritten rules into machine-enforceable constraints. Social Graph makes governance seniority-aware.",
    },
    {
      tag: "FOUNDATION",
      icon: Lock,
      tagColor: "text-success",
      title: "Every decision is tamper-evident and auditable",
      desc: "Sovereign Identity gives each agent a W3C DID-compliant cryptographic passport. The Reasoning Ledger generates SHA-256 hashed Proof of Intent blocks with automatic PII redaction. One-click SOC2 and ISO 27001 report generation.",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <MarketingNav />
      <RequestAccessModal open={ctaOpen} onOpenChange={setCtaOpen} />

      {/* ═══ HERO ═══ */}
      <section className="relative pt-32 pb-24 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] rounded-full bg-primary/5 blur-[120px]" />

        <div className="relative max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-8">
            <FadeIn>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/5 text-xs font-medium text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                Now in Private Beta
              </div>
            </FadeIn>

            <FadeIn delay={100}>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight">
                One governance layer for your{" "}
                <span className="bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">
                  entire workforce.
                </span>
              </h1>
            </FadeIn>

            <FadeIn delay={200}>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-lg">
                When agents act alongside your team, every action needs the same
                accountability, transparency, and cultural alignment you expect from people.
                Nzube makes that possible{" "}
                <span className="text-foreground font-medium">before anything executes</span>.
              </p>
            </FadeIn>

            <FadeIn delay={250}>
              <div className="flex flex-wrap gap-4 items-center">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/20 bg-primary/5">
                  <Shield className="h-3 w-3 text-primary" />
                  <span className="text-[10px] font-mono font-bold tracking-wider text-primary">PERMISSIONS</span>
                </div>
                <span className="text-muted-foreground text-xs">+</span>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-info/20 bg-info/5">
                  <BookOpen className="h-3 w-3 text-info" />
                  <span className="text-[10px] font-mono font-bold tracking-wider text-info">CULTURE</span>
                </div>
                <span className="text-muted-foreground text-xs">=</span>
                <span className="text-xs font-medium text-foreground">Complete Governance</span>
              </div>
            </FadeIn>

            <FadeIn delay={300}>
              <div className="flex flex-wrap gap-3">
                <Button size="lg" onClick={() => setCtaOpen(true)} className="gap-2 glow-primary">
                  Request Early Access <ArrowRight className="h-4 w-4" />
                </Button>
                <Button size="lg" variant="outline" className="gap-2" onClick={() => navigate("/sandbox")}>
                  Try the Sandbox <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </FadeIn>
          </div>

          <FadeIn delay={400} className="hidden lg:block">
            <div className="rounded-xl border border-border bg-card/50 backdrop-blur-sm overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
                <div className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-warning/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-success/60" />
                </div>
                <span className="text-xs font-mono text-muted-foreground ml-2">nzube://trace/cr-0847</span>
              </div>
              <div className="p-4">
                <TraceVisualization />
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══ PROBLEM STATEMENT ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-6">THE PROBLEM</p>
          </FadeIn>
          <FadeIn delay={100}>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-3xl">
              The{" "}
              <span className="italic text-primary">accountability gap</span>{" "}
              is growing.
            </h2>
          </FadeIn>
          <FadeIn delay={200}>
            <p className="text-muted-foreground mt-6 max-w-2xl leading-relaxed">
              Humans and agents are making decisions side by side. But only one side has guardrails, audit trails, and cultural norms.
            </p>
          </FadeIn>

          <div className="grid sm:grid-cols-2 gap-6 mt-16">
            {[
              {
                icon: Shield,
                iconColor: "text-primary",
                bgColor: "bg-primary/5",
                borderColor: "border-primary/20",
                title: "No shared rules",
                desc: "Humans follow policies, norms, and escalation paths. Agents don't. The result is two workforces operating under different standards.",
                stat: "Same org. Different rules. No accountability.",
              },
              {
                icon: BookOpen,
                iconColor: "text-info",
                bgColor: "bg-info/5",
                borderColor: "border-info/20",
                title: "No shared visibility",
                desc: "When agents act, there's no audit trail, no reasoning trace, no proof of intent. Stakeholders, auditors, and regulators can't see what happened or why.",
                stat: "If you can't trace it, you can't trust it.",
              },
            ].map((item, i) => (
              <FadeIn key={i} delay={300 + i * 100}>
                <div className={`p-6 rounded-xl border ${item.borderColor} ${item.bgColor} hover:shadow-md transition-all`}>
                  <item.icon className={`h-6 w-6 ${item.iconColor} mb-4`} />
                  <p className="text-xl font-bold text-foreground">{item.title}</p>
                  <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{item.desc}</p>
                  <p className="text-xs text-muted-foreground/70 mt-4 italic border-t border-border pt-3">{item.stat}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ SOLUTION / FEATURES ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-6">THE SOLUTION</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-2xl">
              Unified governance for the{" "}
              <span className="bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">hybrid workforce.</span>
            </h2>
            <p className="text-muted-foreground mt-4 max-w-xl">
              Nzube creates a single governance layer where humans and agents operate under
              the same policies, the same cultural norms, and the same audit trail.
            </p>
          </FadeIn>

          <div className="grid lg:grid-cols-[300px_1fr] gap-8 mt-16">
            <div className="space-y-1">
              {features.map((f, i) => (
                <button
                  key={i}
                  onClick={() => setActiveFeature(i)}
                  className={`w-full text-left px-5 py-4 rounded-lg border-l-2 transition-all ${
                    activeFeature === i
                      ? "bg-accent border-primary"
                      : "border-transparent hover:bg-accent/50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <f.icon className={`h-3.5 w-3.5 ${activeFeature === i ? f.tagColor : "text-muted-foreground"}`} />
                    <p className={`text-xs font-mono font-bold tracking-wider ${activeFeature === i ? f.tagColor : "text-muted-foreground"}`}>{f.tag}</p>
                  </div>
                  <p className={`text-sm mt-1 ${activeFeature === i ? "text-foreground font-medium" : "text-muted-foreground"}`}>{f.title}</p>
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-border bg-card/30 p-8">
              <p className="text-muted-foreground mb-8 leading-relaxed">{features[activeFeature].desc}</p>

              {activeFeature === 0 && (
                <div className="space-y-4">
                  <p className="text-xs font-mono text-muted-foreground">POLICY MESH — HIERARCHICAL INHERITANCE</p>
                  <div className="space-y-2">
                    <div className="p-3 rounded-lg bg-secondary border border-border border-l-2 border-l-destructive">
                      <p className="text-xs font-mono text-destructive font-bold">🔒 GLOBAL (SAFETY)</p>
                      <p className="text-sm text-foreground mt-1">$MAX_SPEND = 500 · No public access · Encryption required</p>
                      <p className="text-[10px] text-muted-foreground mt-1">Inherited by all children. Cannot be overridden.</p>
                    </div>
                    <div className="ml-6 p-3 rounded-lg bg-secondary border border-border border-l-2 border-l-primary">
                      <p className="text-xs font-mono text-primary font-bold">├── PRODUCTION (COMPLIANCE)</p>
                      <p className="text-sm text-muted-foreground mt-1">Inherits global + adds: 7-day backup retention</p>
                    </div>
                    <div className="ml-6 p-3 rounded-lg bg-secondary border border-border border-l-2 border-l-info">
                      <p className="text-xs font-mono text-info font-bold">├── MARKETING (CULTURE)</p>
                      <p className="text-sm text-muted-foreground mt-1">Inherits global security + overrides: $BRAND_VOICE = "casual"</p>
                    </div>
                  </div>
                </div>
              )}

              {activeFeature === 1 && (
                <div className="space-y-4">
                  <p className="text-xs font-mono text-muted-foreground">SKILL GOVERNANCE — THREE-TIER HIERARCHY</p>
                  <div className="space-y-2">
                    <div className="p-3 rounded-lg bg-secondary border border-border border-l-2 border-l-destructive">
                      <p className="text-xs font-mono text-destructive font-bold">TIER 1 — ORG DNA</p>
                      <p className="text-sm text-muted-foreground mt-1">Brand voice · Legal compliance · Data classification</p>
                      <p className="text-[10px] text-muted-foreground mt-1">Universal. Auto-injected. Immutable.</p>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary border border-border border-l-2 border-l-warning">
                      <p className="text-xs font-mono text-warning font-bold">TIER 2 — TEAM PLAYBOOK</p>
                      <p className="text-sm text-muted-foreground mt-1">Engineering PR process · Support tone · Deploy methodology</p>
                      <p className="text-[10px] text-muted-foreground mt-1">Department-scoped. RBAC-controlled.</p>
                    </div>
                    <div className="p-3 rounded-lg bg-secondary border border-border border-l-2 border-l-info">
                      <p className="text-xs font-mono text-info font-bold">TIER 3 — PERSONAL EDGE</p>
                      <p className="text-sm text-muted-foreground mt-1">Meeting summaries · Code style · Draft preferences</p>
                      <p className="text-[10px] text-muted-foreground mt-1">Individual sandbox. Private & sovereign.</p>
                    </div>
                  </div>
                  <div className="mt-4 p-3 rounded-lg bg-info/5 border border-info/20">
                    <p className="text-xs font-mono text-info mb-1">SCL EXAMPLE</p>
                    <p className="text-sm italic text-foreground">"We never push to production on Fridays"</p>
                    <p className="text-[10px] text-muted-foreground mt-1">→ Compiled to: block · soft · temporal: friday · env: production</p>
                  </div>
                </div>
              )}

              {activeFeature === 2 && (
                <div className="space-y-2 font-mono text-sm">
                  <p className="text-muted-foreground">// Proof of Intent Block — CR-0847</p>
                  <div className="mt-4 space-y-3">
                    <div>
                      <p className="text-xs text-primary font-bold">CONTEXT HASH:</p>
                      <p className="text-foreground ml-4 text-xs">sha256:a3f2e7b1…</p>
                    </div>
                    <div>
                      <p className="text-xs text-info font-bold">PREVIOUS BLOCK:</p>
                      <p className="text-muted-foreground ml-4 text-xs">sha256:e7b1c4d9… ← tamper-evident chain</p>
                    </div>
                    <div>
                      <p className="text-xs text-warning font-bold">PII REDACTED:</p>
                      <p className="text-muted-foreground ml-4 text-xs">proposed_config.email, current_config.patient_name</p>
                    </div>
                    <div>
                      <p className="text-xs text-success font-bold">SIGNATURE:</p>
                      <p className="text-muted-foreground ml-4 text-xs">HMAC-SHA256 verified ✓ · Agent: infra-agent-prod</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ═══ HOW IT WORKS ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-6">HOW IT WORKS</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-2xl">
              From intent to execution in three steps
            </h2>
          </FadeIn>

          <div className="grid sm:grid-cols-3 gap-8 mt-16">
            {[
              { step: "01", title: "Define your governance", desc: "Write policies in plain language or choose from pre-built templates. Encode your team's culture with SCL. Scope everything to environments, teams, and resource types.", color: "text-primary" },
              { step: "02", title: "Agents submit through Nzube", desc: "Every AI-initiated action passes through the governance layer via API. Permissions and culture are evaluated in under 2 seconds. Skills are validated against the certification registry.", color: "text-info" },
              { step: "03", title: "Approve, block, or escalate", desc: "Low-risk, culturally aligned changes auto-approve. High-risk or misaligned actions route to the right humans via seniority-aware escalation. Every decision generates a full audit trace.", color: "text-success" },
            ].map((item, i) => (
              <FadeIn key={i} delay={i * 150}>
                <div className="p-6 rounded-xl border border-border hover:border-primary/20 transition-colors bg-card/30">
                  <p className={`text-4xl font-bold ${item.color} opacity-40`}>{item.step}</p>
                  <h3 className="text-lg font-semibold text-foreground mt-4">{item.title}</h3>
                  <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{item.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ METRICS ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-6">PILOT RESULTS</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-2xl">
              What changes when every action is governed
            </h2>
          </FadeIn>

          <div className="grid sm:grid-cols-3 gap-8 mt-16">
            {[
              { ref: stat1.ref, count: stat1.count, suffix: "%", label: "of agent actions fully evaluated against both permissions and culture before execution", color: "text-success" },
              { ref: stat2.ref, count: stat2.count, suffix: "%", label: "reduction in culturally misaligned agent outputs after SCL deployment", color: "text-primary" },
              { ref: stat3.ref, count: stat3.count, suffix: "%", label: "policy adherence rate across permissions and culture in shadow-mode testing", color: "text-info" },
            ].map((s, i) => (
              <div key={i} ref={s.ref} className="p-6 rounded-xl border border-border bg-card/30">
                <p className={`text-5xl font-bold ${s.color}`}>{s.count}{s.suffix}</p>
                <p className="text-sm text-muted-foreground mt-4 leading-relaxed">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ WHO IT'S FOR ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-6">BUILT FOR HIGH-STAKES TEAMS</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-3xl">
              When the stakes are high,{" "}
              <span className="italic text-primary">governance isn't optional.</span>
            </h2>
          </FadeIn>

          <div className="grid sm:grid-cols-3 gap-6 mt-16">
            {[
              {
                role: "CTO / Technical Founders",
                pain: "\"We have agents and humans making decisions side by side. I need one governance model for both.\"",
                gain: "A single accountability layer that applies the same policies, culture, and audit standards to your entire workforce.",
              },
              {
                role: "Security & Compliance",
                pain: "\"Our auditor asked for evidence that AI actions are governed. We had nothing.\"",
                gain: "Tamper-evident reasoning traces for every decision. One-click SOC2 and ISO 27001 report generation.",
              },
              {
                role: "Engineering Leadership",
                pain: "\"Agents should follow the same team norms as everyone else. Right now, they don't.\"",
                gain: "SCL encodes your unwritten rules into enforceable constraints. Social Graph routes decisions by seniority. Skill Certification gates capabilities.",
              },
            ].map((item, i) => (
              <FadeIn key={i} delay={i * 150}>
                <div className="p-6 rounded-xl border border-border bg-card/30 hover:border-primary/20 transition-colors h-full flex flex-col">
                  <h3 className="text-sm font-bold text-primary tracking-wider mb-4">{item.role}</h3>
                  <p className="text-sm italic text-muted-foreground leading-relaxed">{item.pain}</p>
                  <div className="border-t border-border my-4" />
                  <p className="text-sm text-foreground leading-relaxed flex-1">{item.gain}</p>
                </div>
              </FadeIn>
            ))}
          </div>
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
