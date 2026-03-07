import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { RECIPE_CATEGORIES, RECIPE_PACKS, type RecipePack } from "@/lib/recipe-data";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  Search, Download, Shield, ShieldAlert, ShieldCheck, AlertTriangle,
  ChevronRight, Sparkles, Package, CheckCircle2, Loader2, Trash2,
} from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const severityConfig = {
  critical: { icon: ShieldAlert, className: "bg-destructive/15 text-destructive border-destructive/30" },
  high: { icon: AlertTriangle, className: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
  medium: { icon: Shield, className: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
  low: { icon: ShieldCheck, className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
};

export default function Recipes() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedPack, setSelectedPack] = useState<RecipePack | null>(null);
  const [installing, setInstalling] = useState<string | null>(null);
  const [uninstalling, setUninstalling] = useState<string | null>(null);
  const [confirmUninstall, setConfirmUninstall] = useState<RecipePack | null>(null);
  const [installed, setInstalled] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    let packs = RECIPE_PACKS;
    if (selectedCategory) packs = packs.filter((p) => p.categoryId === selectedCategory);
    if (search) {
      const q = search.toLowerCase();
      packs = packs.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          p.platforms.some((pl) => pl.toLowerCase().includes(q))
      );
    }
    return packs;
  }, [search, selectedCategory]);

  const handleInstall = async (pack: RecipePack) => {
    setInstalling(pack.id);
    try {
      const policies = pack.rules.map((rule) => ({
        name: `[${pack.name}] ${rule.description.slice(0, 80)}`,
        description: rule.description,
        severity: rule.severity,
        tier: "safety" as const,
        status: "draft" as const,
        tags: [pack.categoryId, ...pack.platforms.map((p) => p.toLowerCase().replace(/\s+/g, "-"))],
        rule_logic: {
          source: "recipe-library",
          pack_id: pack.id,
          pack_name: pack.name,
          is_new_rule: rule.isNew || false,
        },
      }));

      const { error } = await supabase.from("policies").insert(policies as any);
      if (error) throw error;

      setInstalled((prev) => new Set([...prev, pack.id]));
      toast({
        title: "Pack installed",
        description: `${pack.rules.length} policies created from "${pack.name}" as drafts. Activate them per-environment in the Policy Registry.`,
      });
    } catch (err: any) {
      toast({ title: "Installation failed", description: err.message, variant: "destructive" });
    } finally {
      setInstalling(null);
    }
  };

  const handleUninstall = async (pack: RecipePack) => {
    setUninstalling(pack.id);
    try {
      const { error } = await supabase
        .from("policies")
        .delete()
        .eq("status", "draft")
        .contains("rule_logic", { source: "recipe-library", pack_id: pack.id } as any);
      if (error) throw error;

      setInstalled((prev) => {
        const next = new Set(prev);
        next.delete(pack.id);
        return next;
      });
      setConfirmUninstall(null);
      toast({
        title: "Pack removed",
        description: `All draft policies from "${pack.name}" have been deleted.`,
      });
    } catch (err: any) {
      toast({ title: "Removal failed", description: err.message, variant: "destructive" });
    } finally {
      setUninstalling(null);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    RECIPE_PACKS.forEach((p) => {
      counts[p.categoryId] = (counts[p.categoryId] || 0) + 1;
    });
    return counts;
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Package className="h-6 w-6 text-primary" />
          Policy Recipe Library
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Day-Zero Governance Packs — pre-built policy bundles that translate enterprise fears into deterministic, diff-based rules
        </p>
      </div>

      {/* Search + Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search packs, platforms, or rules..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-secondary"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={selectedCategory === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(null)}
          >
            All ({RECIPE_PACKS.length})
          </Button>
          {RECIPE_CATEGORIES.map((cat) => (
            <Button
              key={cat.id}
              variant={selectedCategory === cat.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat.id)}
              className="gap-1.5"
            >
              <span>{cat.icon}</span>
              <span className="hidden lg:inline">{cat.label}</span>
              <span className="lg:hidden">{cat.label.split(" ")[0]}</span>
              <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0">
                {categoryCounts[cat.id] || 0}
              </Badge>
            </Button>
          ))}
        </div>
      </div>

      {/* Pack Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((pack) => {
          const isInstalled = installed.has(pack.id);
          const isInstalling = installing === pack.id;
          const criticalCount = pack.rules.filter((r) => r.severity === "critical").length;
          const newCount = pack.rules.filter((r) => r.isNew).length;

          return (
            <Card
              key={pack.id}
              className="bg-card border-border hover:border-primary/40 transition-colors cursor-pointer group"
              onClick={() => setSelectedPack(pack)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{pack.icon}</span>
                    <div>
                      <CardTitle className="text-sm leading-tight group-hover:text-primary transition-colors">
                        {pack.name}
                      </CardTitle>
                      <div className="flex gap-1 mt-1 flex-wrap">
                        {pack.platforms.map((p) => (
                          <Badge key={p} variant="outline" className="text-[10px] px-1.5 py-0">
                            {p}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-1" />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground leading-relaxed">{pack.tagline}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="secondary" className="text-[10px]">
                    {pack.rules.length} rules
                  </Badge>
                  {criticalCount > 0 && (
                    <Badge variant="secondary" className="text-[10px] bg-destructive/15 text-destructive border-destructive/30">
                      {criticalCount} critical
                    </Badge>
                  )}
                  {newCount > 0 && (
                    <Badge variant="secondary" className="text-[10px] bg-primary/15 text-primary border-primary/30">
                      <Sparkles className="h-2.5 w-2.5 mr-0.5" />
                      {newCount} new
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Package className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>No packs match your search.</p>
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={!!selectedPack} onOpenChange={(o) => !o && setSelectedPack(null)}>
        {selectedPack && (
          <DialogContent className="max-w-2xl bg-card border-border max-h-[85vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg">
                <span className="text-2xl">{selectedPack.icon}</span>
                {selectedPack.name}
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                {selectedPack.tagline}
              </DialogDescription>
              <div className="flex gap-1.5 pt-1 flex-wrap">
                {selectedPack.platforms.map((p) => (
                  <Badge key={p} variant="outline" className="text-xs">{p}</Badge>
                ))}
              </div>
            </DialogHeader>

            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-5 pb-4">
                {/* The Fear */}
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
                  <h3 className="text-sm font-semibold text-amber-400 flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4" />
                    The Fear
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{selectedPack.fear}</p>
                </div>

                <Separator />

                {/* Rules */}
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">
                    Guardrails ({selectedPack.rules.length} rules)
                  </h3>
                  <div className="space-y-2">
                    {selectedPack.rules.map((rule, i) => {
                      const config = severityConfig[rule.severity];
                      const Icon = config.icon;
                      return (
                        <div
                          key={i}
                          className="flex items-start gap-3 p-3 rounded-md border border-border bg-secondary/50"
                        >
                          <Badge
                            variant="outline"
                            className={`text-[10px] px-1.5 py-0.5 shrink-0 mt-0.5 ${config.className}`}
                          >
                            <Icon className="h-3 w-3 mr-1" />
                            {rule.severity}
                          </Badge>
                          <p className="text-xs text-foreground leading-relaxed flex-1">
                            {rule.description}
                          </p>
                          {rule.isNew && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 shrink-0 bg-primary/15 text-primary border-primary/30">
                              <Sparkles className="h-2.5 w-2.5 mr-0.5" /> New
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </ScrollArea>

            {isAdmin && (
              <div className="flex justify-between gap-2 pt-3 border-t border-border">
                <div>
                  {installed.has(selectedPack.id) && (
                    <Button
                      variant="destructive"
                      size="sm"
                      className="gap-2"
                      onClick={() => setConfirmUninstall(selectedPack)}
                    >
                      <Trash2 className="h-4 w-4" /> Remove Pack
                    </Button>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setSelectedPack(null)}>
                    Close
                  </Button>
                  {installed.has(selectedPack.id) ? (
                    <Button disabled className="gap-2">
                      <CheckCircle2 className="h-4 w-4" /> Installed
                    </Button>
                  ) : (
                    <Button
                      className="gap-2"
                      onClick={() => handleInstall(selectedPack)}
                      disabled={installing === selectedPack.id}
                    >
                      {installing === selectedPack.id ? (
                        <><Loader2 className="h-4 w-4 animate-spin" /> Installing...</>
                      ) : (
                        <><Download className="h-4 w-4" /> Install as Draft Policies</>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        )}
      </Dialog>

      {/* Uninstall Confirmation */}
      <AlertDialog open={!!confirmUninstall} onOpenChange={(o) => !o && setConfirmUninstall(null)}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove "{confirmUninstall?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all <strong>draft</strong> policies created from this pack.
              Active or inactive policies from this pack will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-2"
              onClick={() => confirmUninstall && handleUninstall(confirmUninstall)}
              disabled={uninstalling === confirmUninstall?.id}
            >
              {uninstalling === confirmUninstall?.id ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Removing...</>
              ) : (
                <><Trash2 className="h-4 w-4" /> Remove Pack</>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
