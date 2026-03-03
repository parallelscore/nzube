import { Shield } from "lucide-react";

export function MarketingFooter() {
  return (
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
          ].map((item) => (
            <a key={item.label} href={item.path} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              {item.label}
            </a>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          © 2026 · Powered by{" "}
          <a href="https://parallelscore.com" target="_blank" rel="noopener noreferrer" className="text-[hsl(var(--gold))] hover:underline transition-colors">
            Parallelscore
          </a>
        </p>
      </div>
    </footer>
  );
}
