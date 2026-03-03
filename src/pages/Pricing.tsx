import { useState, useEffect, useRef, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield, ArrowRight, Bot, ShieldCheck, Layers, Check, Minus,
  ChevronDown, ChevronUp
} from "lucide-react";
import { Button } from "@/components/ui/button";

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

// ── Pricing Model Card ─────────────────────────────────────────

function ModelCard({ icon: Icon, title, desc, tag, tagGold }: {
  icon: any; title: string; desc: string; tag: string; tagGold?: boolean;
}) {
  return (
    <div className="flex-1 min-w-[260px] p-6 rounded-xl border border-border bg-card/50 hover:border-primary/20 transition-colors">
      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-5">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-3">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed mb-5">{desc}</p>
      <span className={`text-[10px] font-mono font-bold tracking-[0.15em] px-3 py-1 rounded-full border ${
        tagGold ? "text-primary border-primary/30 bg-primary/5" : "text-muted-foreground border-border bg-secondary/50"
      }`}>
        {tag}
      </span>
    </div>
  );
}

// ── Tier Card ──────────────────────────────────────────────────

interface TierProps {
  name: string;
  badge?: string;
  subtitle: string;
  priceLabel: string;
  features: string[];
  inheritLabel?: string;
  ctaLabel: string;
  ctaGold?: boolean;
  highlighted?: boolean;
  onCta: () => void;
}

function TierCard({ name, badge, subtitle, priceLabel, features, inheritLabel, ctaLabel, ctaGold, highlighted, onCta }: TierProps) {
  return (
    <div className={`relative flex flex-col rounded-xl border p-8 ${
      highlighted
        ? "border-primary/30 bg-[hsl(224_71%_7%)] shadow-[0_0_40px_-10px_hsl(var(--primary)/0.2)]"
        : "border-border bg-[hsl(224_71%_6%)]"
    }`}>
      {badge && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="text-[10px] font-mono font-bold tracking-[0.2em] px-4 py-1 rounded-full bg-primary text-primary-foreground">
            {badge}
          </span>
        </div>
      )}
      <div className="mb-6">
        <h3 className="text-xl font-bold text-foreground">{name}</h3>
        <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
      </div>
      <div className="mb-6">
        <span className="text-3xl font-bold text-foreground">Custom</span>
        <p className="text-xs text-muted-foreground mt-1">{priceLabel}</p>
      </div>
      <div className="border-t border-border pt-6 mb-8 flex-1">
        {inheritLabel && (
          <p className="text-xs text-muted-foreground mb-4 font-medium">Everything in {inheritLabel}, plus:</p>
        )}
        <ul className="space-y-3">
          {features.map((f, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-foreground">
              <Check className="h-4 w-4 text-success shrink-0 mt-0.5" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </div>
      <Button
        className={`w-full ${ctaGold ? "glow-primary" : ""}`}
        variant={ctaGold ? "default" : "outline"}
        onClick={onCta}
      >
        {ctaLabel} <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
      </Button>
    </div>
  );
}

// ── Comparison Table ───────────────────────────────────────────

type CellValue = string | boolean;

interface ComparisonCategory {
  category: string;
  rows: { feature: string; launch: CellValue; scale: CellValue; enterprise: CellValue }[];
}

function CellDisplay({ value }: { value: CellValue }) {
  if (value === true) return <Check className="h-4 w-4 text-success mx-auto" />;
  if (value === false) return <Minus className="h-4 w-4 text-muted-foreground/40 mx-auto" />;
  return <span className="text-sm text-foreground">{value}</span>;
}

const comparisonData: ComparisonCategory[] = [
  {
    category: "GOVERNANCE",
    rows: [
      { feature: "Governed agents", launch: "5", scale: "25", enterprise: "Unlimited" },
      { feature: "Environments", launch: "1", scale: "3", enterprise: "Unlimited" },
      { feature: "Pre-built policy templates", launch: "15", scale: "15", enterprise: "15" },
      { feature: "Custom policies", launch: "10 max", scale: "Unlimited", enterprise: "Unlimited" },
      { feature: "Natural language policy authoring", launch: true, scale: true, enterprise: true },
      { feature: "Policy conflict detection", launch: false, scale: true, enterprise: true },
      { feature: "Environment-scoped policies", launch: false, scale: true, enterprise: true },
    ],
  },
  {
    category: "AGENT MANAGEMENT",
    rows: [
      { feature: "Agent registration & auth", launch: true, scale: true, enterprise: true },
      { feature: "Dynamic trust scoring", launch: "Basic", scale: "Advanced", enterprise: "Advanced" },
      { feature: "Automatic trust adjustment", launch: false, scale: true, enterprise: true },
      { feature: "Agent performance dashboard", launch: true, scale: true, enterprise: true },
    ],
  },
  {
    category: "WORKFLOW",
    rows: [
      { feature: "Auto-approve / block routing", launch: true, scale: true, enterprise: true },
      { feature: "Manual review workflow", launch: true, scale: true, enterprise: true },
      { feature: "Multi-step approval chains", launch: false, scale: true, enterprise: true },
      { feature: "Team-based approvals", launch: false, scale: true, enterprise: true },
      { feature: "Intent templates", launch: false, scale: false, enterprise: true },
    ],
  },
  {
    category: "AUDIT & COMPLIANCE",
    rows: [
      { feature: "Reasoning ledger", launch: true, scale: true, enterprise: true },
      { feature: "Immutable audit log", launch: true, scale: true, enterprise: true },
      { feature: "SOC2 report generation", launch: true, scale: true, enterprise: true },
      { feature: "ISO 27001 reports", launch: false, scale: true, enterprise: true },
      { feature: "Custom report templates", launch: false, scale: false, enterprise: true },
      { feature: "JSON export", launch: true, scale: true, enterprise: true },
      { feature: "PDF export", launch: false, scale: true, enterprise: true },
    ],
  },
  {
    category: "INTEGRATIONS",
    rows: [
      { feature: "REST API", launch: true, scale: true, enterprise: true },
      { feature: "Terraform integration", launch: true, scale: true, enterprise: true },
      { feature: "Webhook notifications", launch: false, scale: true, enterprise: true },
      { feature: "Slack / PagerDuty / Datadog", launch: false, scale: true, enterprise: true },
      { feature: "Custom integrations", launch: false, scale: false, enterprise: true },
    ],
  },
  {
    category: "SUPPORT",
    rows: [
      { feature: "Documentation", launch: true, scale: true, enterprise: true },
      { feature: "Email support", launch: true, scale: true, enterprise: true },
      { feature: "Priority support", launch: false, scale: true, enterprise: true },
      { feature: "Dedicated CSM", launch: false, scale: false, enterprise: true },
      { feature: "SLA guarantee", launch: false, scale: false, enterprise: "99.9%" },
      { feature: "On-premise option", launch: false, scale: false, enterprise: true },
    ],
  },
];

// ── FAQ Accordion ──────────────────────────────────────────────

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-5 text-left group"
      >
        <span className="text-sm font-medium text-foreground pr-4 group-hover:text-primary transition-colors">{q}</span>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />}
      </button>
      <div className={`overflow-hidden transition-all duration-300 ${open ? "max-h-96 pb-5" : "max-h-0"}`}>
        <p className="text-sm text-muted-foreground leading-relaxed">{a}</p>
      </div>
    </div>
  );
}

const faqs = [
  {
    q: "Why price per agent instead of per seat?",
    a: "Because the number of humans on your team doesn't change your governance complexity — the number of AI agents does. A 5-person team with 30 agents needs more governance than a 50-person team with 2 agents. Per-agent pricing means you pay for the governance surface area that matters.",
  },
  {
    q: "What counts as a 'governed agent'?",
    a: "Any AI agent, bot, or automated pipeline registered in IntentOS that submits change requests through the governance API. Each unique agent identity counts as one governed agent. Internal tools that don't submit changes through IntentOS don't count.",
  },
  {
    q: "Do read-only users cost extra?",
    a: "No. Compliance officers, auditors, executives, and anyone who needs to view dashboards, reports, and audit trails gets access at no additional cost. You only pay for agents and governance capacity — never for viewers.",
  },
  {
    q: "What happens if I exceed my agent limit?",
    a: "We'll notify you when you're approaching your limit. You can upgrade your plan anytime. We'll never cut off governance for existing agents — that would defeat the purpose. We'll work with you to right-size your plan.",
  },
  {
    q: "Is there a free trial?",
    a: "We offer a 30-day proof-of-value pilot with full Scale-tier access. You'll work with our team to configure policies, register agents, and run governance in shadow mode — evaluating everything without blocking anything — so you can see the value before committing.",
  },
  {
    q: "Can I start with Launch and upgrade later?",
    a: "Absolutely. Most customers start with Launch to validate the approach, then upgrade to Scale once they're governing more than 5 agents. Your policies, audit trails, and agent history all carry over.",
  },
  {
    q: "Do you offer annual discounts?",
    a: "Yes. Annual contracts include a meaningful discount over monthly billing. Enterprise plans are annual by default. Talk to our team for details.",
  },
];

// ── Main Page ──────────────────────────────────────────────────

export default function Pricing() {
  const navigate = useNavigate();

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
            <a href="/product" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Product</a>
            <a href="/use-cases" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Use Cases</a>
            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Docs</a>
            <a href="/pricing" className="text-sm text-foreground font-medium transition-colors">Pricing</a>
            <Button size="sm" onClick={() => navigate("/auth")}>
              Sign In <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </Button>
          </div>
          <Button size="sm" className="md:hidden" onClick={() => navigate("/auth")}>Sign In</Button>
        </div>
      </nav>

      {/* ═══ SECTION 1: HERO ═══ */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] rounded-full bg-primary/5 blur-[120px]" />

        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <FadeIn>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] tracking-tight">
              Pricing that scales with your{" "}
              <span className="bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">agent fleet</span>.
            </h1>
          </FadeIn>
          <FadeIn delay={100}>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto mt-8">
              IntentOS is priced per governed agent — not per seat. As your AI footprint grows,
              your governance grows with it. No per-user fees. No surprises.
            </p>
          </FadeIn>
          <FadeIn delay={200}>
            <div className="mt-8 inline-flex items-center gap-3 px-6 py-3 rounded-lg border border-primary/30 bg-primary/5">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              <span className="text-sm text-foreground">Currently in private beta. Pricing is available during the demo process.</span>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══ SECTION 2: PRICING MODEL ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-6">HOW PRICING WORKS</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight max-w-2xl">Pay for what you govern</h2>
          </FadeIn>

          <FadeIn delay={100}>
            <div className="flex flex-wrap gap-6 mt-12">
              <ModelCard
                icon={Bot}
                title="Governed Agents"
                desc="Your base cost scales with the number of AI agents registered in IntentOS. Each agent gets full governance: policy evaluation, trust scoring, reasoning traces, and audit logging."
                tag="YOUR PRIMARY PRICING VECTOR"
                tagGold
              />
              <ModelCard
                icon={ShieldCheck}
                title="Policy Evaluations"
                desc="Each time an agent submits a change request, IntentOS evaluates it against your active policy set. High-volume teams get volume pricing on evaluations."
                tag="USAGE-BASED COMPONENT"
              />
              <ModelCard
                icon={Layers}
                title="Environments & Teams"
                desc="Add environments (production, staging, dev) and configure team-based approval chains. Core environments included — additional environments available as your org scales."
                tag="SCALES WITH COMPLEXITY"
              />
            </div>
          </FadeIn>

          <FadeIn delay={200}>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-3xl mt-10">
              This model means you never pay for unused seats. A 5-person platform team governing 30 agents
              pays based on the 30 agents — not on headcount. And your compliance team, auditors, and leadership
              get read-only access at no additional cost.
            </p>
          </FadeIn>
        </div>
      </section>

      {/* ═══ SECTION 3: THREE TIERS ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
            <FadeIn delay={0}>
              <TierCard
                name="Launch"
                subtitle="For teams starting with AI governance"
                priceLabel="Contact us for pricing"
                features={[
                  "Up to 5 governed agents",
                  "1 environment (production)",
                  "15 pre-built policy templates",
                  "Natural language policy authoring",
                  "Full reasoning ledger",
                  "Basic compliance reports (SOC2)",
                  "Email support",
                  "API access",
                ]}
                ctaLabel="Request Access"
                onCta={() => navigate("/auth")}
              />
            </FadeIn>
            <FadeIn delay={100}>
              <TierCard
                name="Scale"
                badge="MOST POPULAR"
                subtitle="For growing infrastructure teams"
                priceLabel="Contact us for pricing"
                highlighted
                inheritLabel="Launch"
                features={[
                  "Up to 25 governed agents",
                  "3 environments",
                  "Unlimited custom policies",
                  "AI-powered policy conflict detection",
                  "Dynamic agent trust scoring",
                  "Multi-step approval chains",
                  "Webhook integrations (Slack, PagerDuty, Datadog)",
                  "SOC2 + ISO 27001 report templates",
                  "Priority support",
                  "Dedicated onboarding",
                ]}
                ctaLabel="Talk to Sales"
                ctaGold
                onCta={() => navigate("/auth")}
              />
            </FadeIn>
            <FadeIn delay={200}>
              <TierCard
                name="Enterprise"
                subtitle="For organizations governing at scale"
                priceLabel="Annual contract"
                inheritLabel="Scale"
                features={[
                  "Unlimited governed agents",
                  "Unlimited environments",
                  "Custom compliance report templates",
                  "Custom dashboard configurations",
                  "Intent templates library",
                  "SSO / SAML integration",
                  "Dedicated customer success manager",
                  "SLA guarantees (99.9% uptime)",
                  "Custom integrations",
                  "On-premise deployment option",
                ]}
                ctaLabel="Contact Enterprise Sales"
                onCta={() => navigate("/auth")}
              />
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ═══ SECTION 4: COMPARISON TABLE ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-5xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-muted-foreground mb-6">COMPARE PLANS</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight mb-12">Full feature breakdown</h2>
          </FadeIn>

          <FadeIn delay={100}>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/30">
                    <th className="text-left px-5 py-4 text-xs font-mono font-bold tracking-wider text-muted-foreground w-[40%]">FEATURE</th>
                    <th className="text-center px-5 py-4 text-xs font-mono font-bold tracking-wider text-muted-foreground">LAUNCH</th>
                    <th className="text-center px-5 py-4 text-xs font-mono font-bold tracking-wider text-primary">SCALE</th>
                    <th className="text-center px-5 py-4 text-xs font-mono font-bold tracking-wider text-muted-foreground">ENTERPRISE</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisonData.map((cat) => (
                    <>
                      <tr key={cat.category} className="bg-accent/30">
                        <td colSpan={4} className="px-5 py-3 text-[10px] font-mono font-bold tracking-[0.2em] text-muted-foreground">{cat.category}</td>
                      </tr>
                      {cat.rows.map((row) => (
                        <tr key={row.feature} className="border-b border-border/30 hover:bg-accent/10 transition-colors">
                          <td className="px-5 py-3 text-sm text-foreground">{row.feature}</td>
                          <td className="px-5 py-3 text-center"><CellDisplay value={row.launch} /></td>
                          <td className="px-5 py-3 text-center"><CellDisplay value={row.scale} /></td>
                          <td className="px-5 py-3 text-center"><CellDisplay value={row.enterprise} /></td>
                        </tr>
                      ))}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ═══ SECTION 5: FAQ ═══ */}
      <section className="py-24 border-t border-border/50">
        <div className="max-w-3xl mx-auto px-6">
          <FadeIn>
            <p className="text-xs font-mono font-bold tracking-[0.2em] text-muted-foreground mb-6">FREQUENTLY ASKED</p>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight mb-12">Pricing questions, answered.</h2>
          </FadeIn>
          <FadeIn delay={100}>
            <div className="border-t border-border">
              {faqs.map((faq, i) => (
                <FAQItem key={i} q={faq.q} a={faq.a} />
              ))}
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
              Not sure which plan{" "}
              <span className="bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">fits</span>?
            </h2>
          </FadeIn>
          <FadeIn delay={100}>
            <p className="text-muted-foreground mt-6 max-w-lg mx-auto leading-relaxed">
              Book a 20-minute call. We'll map IntentOS to your agent footprint and recommend the right starting point.
            </p>
          </FadeIn>
          <FadeIn delay={200}>
            <div className="flex flex-wrap justify-center gap-4 mt-10">
              <Button size="lg" onClick={() => navigate("/auth")} className="gap-2 glow-primary">
                Schedule a Call <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" className="gap-2" onClick={() => navigate("/auth")}>
                Request Beta Access
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-6">No commitment required. No credit card needed.</p>
          </FadeIn>
        </div>
      </section>

      {/* ═══ FOOTER ═══ */}
      <footer className="border-t border-border/50 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-primary">
              <Shield className="h-3 w-3 text-primary-foreground" />
            </div>
            <span className="text-sm font-bold">IntentOS</span>
          </div>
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
