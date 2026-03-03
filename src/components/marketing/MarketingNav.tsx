import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Shield, ArrowRight, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RequestAccessModal } from "./RequestAccessModal";

const navLinks = [
  { label: "Product", path: "/product" },
  { label: "Use Cases", path: "/use-cases" },
  { label: "Docs", path: "#" },
  { label: "Pricing", path: "/pricing" },
];

export function MarketingNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [ctaOpen, setCtaOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <>
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
              <Shield className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold tracking-tight">IntentOS</span>
          </a>
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.path}
                className={`text-sm transition-colors ${
                  isActive(link.path) ? "text-foreground font-medium" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {link.label}
              </a>
            ))}
            <Button size="sm" onClick={() => navigate("/auth")}>
              Sign In <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </Button>
          </div>
          <button
            className="md:hidden p-2 text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </nav>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] bg-background flex flex-col">
          <div className="flex items-center justify-between px-6 h-16 border-b border-border/50">
            <a href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
                <Shield className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold tracking-tight">IntentOS</span>
            </a>
            <button
              className="p-2 text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.path}
                onClick={() => setMobileOpen(false)}
                className={`text-2xl font-semibold transition-colors ${
                  isActive(link.path) ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {link.label}
              </a>
            ))}
          </div>
          <div className="p-6 border-t border-border/50 flex flex-col gap-3">
            <Button size="lg" className="w-full glow-primary" onClick={() => { setMobileOpen(false); setCtaOpen(true); }}>
              Request Access <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
            <Button size="lg" variant="outline" className="w-full" onClick={() => { setMobileOpen(false); navigate("/auth"); }}>
              Sign In
            </Button>
          </div>
        </div>
      )}

      <RequestAccessModal open={ctaOpen} onOpenChange={setCtaOpen} />
    </>
  );
}

export function useRequestAccess() {
  const [open, setOpen] = useState(false);
  return { open, setOpen, Modal: () => <RequestAccessModal open={open} onOpenChange={setOpen} /> };
}
