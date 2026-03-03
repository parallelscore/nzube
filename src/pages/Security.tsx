import { Shield, ArrowLeft, Lock, Server, Eye, FileCheck, ShieldCheck, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function Security() {
  const navigate = useNavigate();

  const practices = [
    { icon: Lock, title: "Encryption", desc: "All data is encrypted at rest (AES-256) and in transit (TLS 1.3). API keys and secrets are hashed using industry-standard algorithms." },
    { icon: Server, title: "Infrastructure", desc: "Hosted on SOC2-compliant cloud infrastructure with automated backups, failover, and disaster recovery procedures." },
    { icon: Eye, title: "Access Controls", desc: "Role-based access control (RBAC) with least-privilege principles. All administrative actions are logged and auditable." },
    { icon: FileCheck, title: "Compliance", desc: "Designed to support SOC2 Type II, ISO 27001, and GDPR compliance requirements. Audit-ready reporting built in." },
    { icon: ShieldCheck, title: "Penetration Testing", desc: "Regular third-party penetration testing and vulnerability assessments. Responsible disclosure program for security researchers." },
    { icon: AlertTriangle, title: "Incident Response", desc: "24-hour incident response SLA. Documented incident response procedures with post-mortem analysis and customer notification." },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
              <Shield className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold tracking-tight">IntentOS</span>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-16">
        <p className="text-xs font-mono font-bold tracking-[0.2em] text-primary mb-4">TRUST</p>
        <h1 className="text-3xl sm:text-4xl font-bold mb-2">Security</h1>
        <p className="text-sm text-muted-foreground mb-12">How we protect your data and infrastructure</p>

        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">Our Commitment</h2>
            <p className="text-muted-foreground leading-relaxed">
              IntentOS is a governance layer — security isn't a feature, it's the foundation. We evaluate every AI agent action before execution, and we hold ourselves to the same rigorous standards we help our customers enforce. Your policies, configurations, and audit data are treated with the highest level of care.
            </p>
          </section>

          <div className="grid sm:grid-cols-2 gap-4 mt-8">
            {practices.map((p) => (
              <div key={p.title} className="p-6 rounded-xl border border-border bg-card/30 hover:border-primary/20 transition-colors">
                <p.icon className="h-5 w-5 text-primary mb-3" />
                <h3 className="text-sm font-semibold text-foreground mb-2">{p.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>

          <section className="space-y-3 mt-12">
            <h2 className="text-xl font-semibold text-foreground">Data Isolation</h2>
            <p className="text-muted-foreground leading-relaxed">
              Each organization's data is logically isolated with row-level security policies enforced at the database level. Cross-tenant data access is architecturally impossible. All API requests are authenticated and authorized before processing.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">Audit Logging</h2>
            <p className="text-muted-foreground leading-relaxed">
              Every action within IntentOS — policy changes, agent evaluations, approval decisions, user logins — is recorded in an immutable audit log. These logs are available for export and can be used as evidence for compliance audits.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-foreground">Responsible Disclosure</h2>
            <p className="text-muted-foreground leading-relaxed">
              If you discover a security vulnerability, please report it to <span className="text-foreground">security@intentos.dev</span>. We acknowledge receipt within 24 hours and aim to provide a fix within 72 hours for critical issues. We do not pursue legal action against researchers who follow responsible disclosure practices.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
