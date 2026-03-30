import { useState, useEffect, useRef, ReactNode } from "react";
import { Shield, ArrowRight, CheckCircle, XCircle, AlertTriangle, ChevronRight } from "lucide-react";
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
    const timer = setInterval(() => setStep(s => (s + 1) % 4), 2200);
    return () => clearInterval(timer);
  }, []);

  const steps = [
    { label: "INTENT", desc: "Deploy SOC2-compliant database", color: "hsl(var(--primary))" },
    { label: "EVALUATE", desc: "14 policies checked in 1.2s", color: "hsl(var(--info))" },
    { label: "DECIDE", desc: "1 violation blocked, 13 passed", color: "hsl(var(--destructive))" },
    { label: "TRACE", desc: "Full reasoning artifact generated", color: "hsl(var(--success))" },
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

// ── Policy Eval Card ──────────────────────────────────────────

function PolicyEvalCard({ name, result, delay }: { name: string; result: "pass" | "fail" | "warning"; delay: number }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const Icon = result === "pass" ? CheckCircle : result === "fail" ? XCircle : AlertTriangle;
  const colorClass = result === "pass" ? "text-success" : result === "fail" ? "text-destructive" : "text-warning";

  return (
    <div
      ref={ref}
      className={`flex items-center gap-3 p-3 rounded-lg bg-card border border-border transition-all duration-500 ${visible ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-4"}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      <Icon className={`h-4 w-4 shrink-0 ${colorClass}`} />
      <span className="text-sm text-foreground flex-1 truncate">{name}</span>
      <span className={`text-xs font-mono font-medium ${colorClass}`}>{result}</span>
    </div>
  );
}

// ── Main Landing Page ──────────────────────────────────────────

export default function Landing() {
  const [activeFeature, setActiveFeature] = useState(0);
  const [ctaOpen, setCtaOpen] = useState(false);

  const stat1 = useCountUp(100, 2000);
  const stat2 = useCountUp(75, 2000);
  const stat3 = useCountUp(94, 2000);

  const features = [
    {
      tag: "PERMISSIONS",
      title: "Control what your agents can do",
      desc: "Policy Mesh, environment scoping, budget guardrails, and approval chains ensure agents never exceed their authority. Every action is evaluated against hierarchical rules before it executes — unauthorized actions are blocked instantly.",
    },
    {
      tag: "CULTURE",
      title: "Shape how they do it",
      desc: "Skill certification, soft-constraint language (SCL), and social graph context ensure agents act the way your team would. Brand voice, methodology, seniority-aware routing — your unwritten rules, enforced at machine speed.",
    },
    {
      tag: "FOUNDATION",
      title: "Tamper-evident audit for every decision",
      desc: "Sovereign identity, reasoning ledger, and cryptographic proof-of-intent ensure every governance decision is traceable, immutable, and compliance-ready. SOC2, HIPAA, ISO 27001 — evidence generated automatically.",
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
                Control what agents can do.{" "}
                <span className="bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">
                  Shape how they do it.
                </span>
              </h1>
            </FadeIn>

            <FadeIn delay={200}>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-lg">
                Nzube is the governance OS for autonomous agents.
                Two pillars — Permissions and Culture — ensure every agent action is
                authorized, culturally aligned, and fully traceable
                — <span className="text-foreground font-medium">before it executes</span>.
              </p>
            </FadeIn>

            <FadeIn delay={300}>
              <div className="flex flex-wrap gap-3">
                <Button size="lg" onClick={() => setCtaOpen(true)} className="gap-2 glow-primary">
                  Request Early Access <ArrowRight className="h-4 w-4" />
                </Button>
                <Button size="lg" variant="outline" className="gap-2" onClick={() => setCtaOpen(true)}>
                  Watch the Demo <ChevronRight className="h-4 w-4" />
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
              Your AI agents are getting{" "}
              <span className="italic text-primary">extraordinarily efficient</span>{" "}
              at doing the wrong things.
            </h2>
          </FadeIn>
          <FadeIn delay={200}>
            <p className="text-muted-foreground mt-6 max-w-2xl leading-relaxed">
              Models are getting smarter every quarter. But smarter doesn't mean aligned.
              Without a governance layer, autonomous agents optimize for speed while
              quietly eroding your security, compliance, and strategic intent.
            </p>
          </FadeIn>

          <div className="grid sm:grid-cols-2 gap-6 mt-16">
            {[
              { num: "Permissions Gap", label: "Agents provision resources, modify configs, and spend budgets without proper authorization checks", icon: "🔓", sub: "73% of enterprises can't fully audit their autonomous agents" },
              { num: "Culture Gap", label: "Agents execute correctly but ignore brand voice, team methodology, seniority protocols, and unwritten rules", icon: "🎭", sub: "The Alignment Gap — where efficiency meets cultural blindness" },
            ].map((item, i) => (
              <FadeIn key={i} delay={300 + i * 100}>
                <div className="p-6 rounded-xl border border-border bg-card/50 hover:border-primary/30 transition-colors">
                  <span className="text-2xl mb-3 block">{item.icon}</span>
                  <p className="text-xl font-bold text-foreground">{item.num}</p>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{item.label}</p>
                  <p className="text-xs text-muted-foreground/70 mt-3 italic">{item.sub}</p>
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
              One governance layer.<br />Every agent. Every action.
            </h2>
            <p className="text-muted-foreground mt-4 max-w-xl">
              Nzube sits between your AI agents and your infrastructure.
              Nothing executes without being evaluated, traced, and governed.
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
                  <p className={`text-xs font-mono font-bold tracking-wider ${activeFeature === i ? "text-primary" : "text-muted-foreground"}`}>{f.tag}</p>
                  <p className={`text-sm mt-1 ${activeFeature === i ? "text-foreground font-medium" : "text-muted-foreground"}`}>{f.title}</p>
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-border bg-card/30 p-8">
              <p className="text-muted-foreground mb-8 leading-relaxed">{features[activeFeature].desc}</p>

              {activeFeature === 0 && (
                <div className="space-y-4">
                  <p className="text-xs font-mono text-muted-foreground">Policy Mesh — Hierarchical Inheritance</p>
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
                  <p className="text-xs font-mono text-muted-foreground">Agent Sovereign Identity (DID)</p>
                  <pre className="p-4 rounded-lg bg-secondary border border-border text-xs font-mono text-muted-foreground overflow-x-auto">
{`{
  "id": "did:nzube:agent:infra-prod-01",
  "nzube:trustScore": 87,
  "nzube:trustLevel": "trusted",
  "nzube:complianceCerts": ["SOC2-Type-II"],
  "nzube:policyLineage": {
    "lastGovernedBy": "did:nzube:org:acme",
    "governanceMode": "enforce"
  },
  "nzube:authorizedScopes": {
    "resources": ["ec2_instance", "rds_instance"],
    "environments": ["did:nzube:env:production"]
  }
}`}
                  </pre>
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 border border-success/30">
                    <CheckCircle className="h-4 w-4 text-success" />
                    <div>
                      <p className="text-xs font-medium text-success">Loan Credential Verified</p>
                      <p className="text-[10px] text-muted-foreground">Trust score and compliance certs shared. Training weights remain private.</p>
                    </div>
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
              Three steps between intent and infrastructure
            </h2>
          </FadeIn>

          <div className="grid sm:grid-cols-3 gap-8 mt-16">
            {[
              { step: "01", title: "Define your governance", desc: "Write policies in plain language or choose from pre-built templates. Scope them to environments, teams, and resource types.", color: "text-primary" },
              { step: "02", title: "Agents submit through Nzube", desc: "Every AI-initiated infrastructure change passes through the governance layer via API. Evaluation happens in under 2 seconds.", color: "text-info" },
              { step: "03", title: "Approve, block, or escalate", desc: "Low-risk changes auto-approve. High-risk changes route to human reviewers. Every decision generates a full audit trace.", color: "text-success" },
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
              { ref: stat1.ref, count: stat1.count, suffix: "%", label: "of agent actions fully evaluated and traced before execution", color: "text-success" },
              { ref: stat2.ref, count: stat2.count, suffix: "%", label: "reduction in manual infrastructure ticket latency", color: "text-primary" },
              { ref: stat3.ref, count: stat3.count, suffix: "%", label: "policy adherence rate in shadow-mode testing", color: "text-info" },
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
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-6">BUILT FOR</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-3xl">
              Everyone who loses sleep over{" "}
              <span className="italic text-primary">what the agents are doing</span>
            </h2>
          </FadeIn>

          <div className="grid sm:grid-cols-3 gap-6 mt-16">
            {[
              {
                role: "Platform Engineering",
                pain: "\"We have 40 Terraform pipelines and no idea which ones AI agents are modifying.\"",
                gain: "Every agent-initiated change evaluated against your policies before it touches infrastructure.",
              },
              {
                role: "Security & Compliance",
                pain: "\"Our auditor asked for evidence that AI actions are governed. We had nothing.\"",
                gain: "Immutable reasoning traces for every decision. Export SOC2-ready reports in one click.",
              },
              {
                role: "Engineering Leadership",
                pain: "\"We're moving fast with AI agents but I can't tell you what they've actually done.\"",
                gain: "Real-time dashboard showing every agent, every action, every decision — with trust scores that adapt.",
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
              Take control of your{" "}
              <span className="bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">autonomous future</span>.
            </h2>
          </FadeIn>
          <FadeIn delay={100}>
            <p className="text-muted-foreground mt-6 max-w-lg mx-auto leading-relaxed">
              Nzube is in private beta with select infrastructure teams.
              Request access to see how governance-first AI actually works.
            </p>
          </FadeIn>
          <FadeIn delay={200}>
            <div className="flex flex-wrap justify-center gap-4 mt-10">
              <Button size="lg" onClick={() => setCtaOpen(true)} className="gap-2 glow-primary">
                Request Early Access <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" className="gap-2" onClick={() => setCtaOpen(true)}>
                Talk to Our Team
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
