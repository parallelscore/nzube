import { WIDGET_CATALOG, type WidgetMeta, type WidgetType } from "@/lib/dashboard-presets";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Plus, BarChart3, Hash, List, Star } from "lucide-react";
import { useState } from "react";

interface Props {
  onAdd: (type: WidgetType) => void;
  existingTypes: WidgetType[];
}

const categoryIcons = {
  metric: Hash,
  chart: BarChart3,
  list: List,
  special: Star,
};

const categoryLabels = {
  metric: "Metrics",
  chart: "Charts",
  list: "Lists",
  special: "Special",
};

export function AddWidgetPanel({ onAdd, existingTypes }: Props) {
  const [open, setOpen] = useState(false);
  const categories = ["metric", "chart", "list", "special"] as const;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1.5">
          <Plus className="h-3.5 w-3.5" /> Add Widget
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[380px] overflow-auto">
        <SheetHeader>
          <SheetTitle className="text-foreground">Add Widget</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-6">
          {categories.map(cat => {
            const Icon = categoryIcons[cat];
            const items = WIDGET_CATALOG.filter(w => w.category === cat);
            return (
              <div key={cat}>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5" /> {categoryLabels[cat]}
                </h3>
                <div className="space-y-1">
                  {items.map(w => (
                    <button
                      key={w.type}
                      onClick={() => { onAdd(w.type); setOpen(false); }}
                      className="w-full text-left p-3 rounded-lg bg-secondary hover:bg-accent/50 transition-colors"
                    >
                      <p className="text-sm font-medium text-foreground">{w.label}</p>
                      <p className="text-xs text-muted-foreground">{w.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
