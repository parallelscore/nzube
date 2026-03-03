import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ChevronDown, Plus, Copy, Star, Trash2, Layout } from "lucide-react";
import { DASHBOARD_PRESETS, type PresetDashboard } from "@/lib/dashboard-presets";
import type { DashboardConfig } from "@/hooks/useDashboardConfig";

interface Props {
  dashboards: DashboardConfig[];
  activeDashboard: DashboardConfig | null;
  onSwitch: (id: string) => void;
  onCreateEmpty: (name: string) => void;
  onCreateFromPreset: (preset: PresetDashboard) => void;
  onDuplicate: (id: string) => void;
  onSetDefault: (id: string) => void;
  onDelete: (id: string) => void;
}

export function DashboardSwitcher({ dashboards, activeDashboard, onSwitch, onCreateEmpty, onCreateFromPreset, onDuplicate, onSetDefault, onDelete }: Props) {
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [showPresets, setShowPresets] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5">
            <Layout className="h-3.5 w-3.5" />
            {activeDashboard?.name || "Dashboard"}
            <ChevronDown className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          {dashboards.map(d => (
            <DropdownMenuItem key={d.id} onClick={() => onSwitch(d.id)} className="justify-between">
              <span className="truncate">{d.name}</span>
              {d.is_default && <Star className="h-3 w-3 text-warning shrink-0" />}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5 mr-2" /> New Dashboard
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setShowPresets(true)}>
            <Layout className="h-3.5 w-3.5 mr-2" /> From Preset…
          </DropdownMenuItem>
          {activeDashboard && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onDuplicate(activeDashboard.id)}>
                <Copy className="h-3.5 w-3.5 mr-2" /> Duplicate
              </DropdownMenuItem>
              {!activeDashboard.is_default && (
                <DropdownMenuItem onClick={() => onSetDefault(activeDashboard.id)}>
                  <Star className="h-3.5 w-3.5 mr-2" /> Set as Default
                </DropdownMenuItem>
              )}
              {dashboards.length > 1 && (
                <DropdownMenuItem onClick={() => onDelete(activeDashboard.id)} className="text-destructive">
                  <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                </DropdownMenuItem>
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Dashboard</DialogTitle></DialogHeader>
          <Input placeholder="Dashboard name" value={newName} onChange={e => setNewName(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={() => { if (newName.trim()) { onCreateEmpty(newName.trim()); setNewName(""); setCreateOpen(false); } }}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preset Dialog */}
      <Dialog open={showPresets} onOpenChange={setShowPresets}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Start from Preset</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {DASHBOARD_PRESETS.map(preset => (
              <button
                key={preset.name}
                onClick={() => { onCreateFromPreset(preset); setShowPresets(false); }}
                className="w-full text-left p-4 rounded-lg bg-secondary hover:bg-accent/50 transition-colors"
              >
                <p className="text-sm font-semibold text-foreground">{preset.name}</p>
                <p className="text-xs text-muted-foreground mt-1">{preset.description}</p>
                <p className="text-xs text-muted-foreground mt-1">{preset.widgets.length} widgets</p>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
