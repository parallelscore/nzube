import { useState, useCallback, useMemo } from "react";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useDashboardConfig, type DashboardWidget } from "@/hooks/useDashboardConfig";
import { WidgetRenderer } from "@/components/dashboard/WidgetRenderer";
import { AddWidgetPanel } from "@/components/dashboard/AddWidgetPanel";
import { DashboardSwitcher } from "@/components/dashboard/DashboardSwitcher";
import { Button } from "@/components/ui/button";
import { getWidgetMeta, type WidgetType, type WidgetDefinition } from "@/lib/dashboard-presets";
import { Pencil, Save, X, Trash2, GripVertical, Maximize2, Minimize2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const ROW_HEIGHT = 160; // px per grid row

export default function Dashboard() {
  const dashData = useDashboardData();
  const {
    dashboards, activeDashboard, widgets, loading: configLoading,
    switchDashboard, setDefault, deleteDashboard, duplicateDashboard,
    createDashboardFromPreset, createEmptyDashboard, saveWidgets,
  } = useDashboardConfig();

  const [editMode, setEditMode] = useState(false);
  const [editWidgets, setEditWidgets] = useState<WidgetDefinition[]>([]);

  const enterEditMode = useCallback(() => {
    setEditWidgets(widgets.map(w => ({
      id: w.id,
      widget_type: w.widget_type,
      position: { ...w.position },
      config: { ...w.config },
    })));
    setEditMode(true);
  }, [widgets]);

  const cancelEdit = () => { setEditMode(false); setEditWidgets([]); };

  const handleSave = async () => {
    if (!activeDashboard) return;
    await saveWidgets(activeDashboard.id, editWidgets);
    setEditMode(false);
    setEditWidgets([]);
  };

  const addWidget = (type: WidgetType) => {
    const meta = getWidgetMeta(type);
    // Find next available row
    const maxRow = editWidgets.reduce((max, w) => Math.max(max, w.position.row + w.position.height), 0);
    setEditWidgets(prev => [...prev, {
      widget_type: type,
      position: { row: maxRow, col: 0, width: meta.defaultWidth, height: meta.defaultHeight },
      config: {},
    }]);
  };

  const removeWidget = (idx: number) => {
    setEditWidgets(prev => prev.filter((_, i) => i !== idx));
  };

  const resizeWidget = (idx: number, width: number) => {
    setEditWidgets(prev => prev.map((w, i) => i === idx ? { ...w, position: { ...w.position, width } } : w));
  };

  const moveWidget = (idx: number, direction: "up" | "down") => {
    setEditWidgets(prev => {
      const arr = [...prev];
      const swap = direction === "up" ? idx - 1 : idx + 1;
      if (swap < 0 || swap >= arr.length) return arr;
      // Swap row positions
      const tmpRow = arr[idx].position.row;
      arr[idx] = { ...arr[idx], position: { ...arr[idx].position, row: arr[swap].position.row } };
      arr[swap] = { ...arr[swap], position: { ...arr[swap].position, row: tmpRow } };
      [arr[idx], arr[swap]] = [arr[swap], arr[idx]];
      return arr;
    });
  };

  // Layout: sort by row then col, group into visual rows
  const displayWidgets = editMode ? editWidgets : widgets.map(w => ({
    widget_type: w.widget_type,
    position: w.position,
    config: w.config,
  }));

  const sortedWidgets = useMemo(() =>
    [...displayWidgets].sort((a, b) => a.position.row - b.position.row || a.position.col - b.position.col),
    [displayWidgets]
  );

  // Group by row for a flex-wrap layout approach
  const rows = useMemo(() => {
    const rowMap = new Map<number, typeof sortedWidgets>();
    sortedWidgets.forEach(w => {
      const r = w.position.row;
      if (!rowMap.has(r)) rowMap.set(r, []);
      rowMap.get(r)!.push(w);
    });
    return Array.from(rowMap.entries()).sort((a, b) => a[0] - b[0]);
  }, [sortedWidgets]);

  if (dashData.loading || configLoading) {
    return <div className="text-muted-foreground animate-pulse">Loading dashboard…</div>;
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <DashboardSwitcher
            dashboards={dashboards}
            activeDashboard={activeDashboard}
            onSwitch={switchDashboard}
            onCreateEmpty={createEmptyDashboard}
            onCreateFromPreset={createDashboardFromPreset}
            onDuplicate={duplicateDashboard}
            onSetDefault={setDefault}
            onDelete={deleteDashboard}
          />
          <h1 className="text-xl font-bold text-foreground">{activeDashboard?.name || "Dashboard"}</h1>
        </div>
        <div className="flex items-center gap-2">
          {editMode ? (
            <>
              <AddWidgetPanel onAdd={addWidget} existingTypes={editWidgets.map(w => w.widget_type)} />
              <Button size="sm" variant="outline" onClick={cancelEdit} className="gap-1.5">
                <X className="h-3.5 w-3.5" /> Cancel
              </Button>
              <Button size="sm" onClick={handleSave} className="gap-1.5">
                <Save className="h-3.5 w-3.5" /> Save Layout
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={enterEditMode} className="gap-1.5">
              <Pencil className="h-3.5 w-3.5" /> Edit Dashboard
            </Button>
          )}
        </div>
      </div>

      {/* Widget Grid */}
      {sortedWidgets.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-lg">No widgets yet</p>
          <p className="text-sm mt-1">Click "Edit Dashboard" to start adding widgets.</p>
        </div>
      )}

      <div className="space-y-4">
        {rows.map(([rowIdx, rowWidgets]) => (
          <div key={rowIdx} className="grid grid-cols-12 gap-4" style={{ minHeight: `${ROW_HEIGHT}px` }}>
            {rowWidgets.map((w, i) => {
              const globalIdx = sortedWidgets.indexOf(w);
              return (
                <div
                  key={`${w.widget_type}-${rowIdx}-${i}`}
                  className="relative"
                  style={{
                    gridColumn: `span ${Math.min(w.position.width, 12)}`,
                    minHeight: `${w.position.height * ROW_HEIGHT}px`,
                  }}
                >
                  {editMode && (
                    <div className="absolute top-1 right-1 z-10 flex items-center gap-1 bg-background/80 backdrop-blur rounded-md p-0.5 border border-border">
                      <button onClick={() => moveWidget(globalIdx, "up")} className="p-1 hover:bg-accent rounded text-muted-foreground hover:text-foreground" title="Move up">
                        <GripVertical className="h-3 w-3" />
                      </button>
                      <Select value={String(w.position.width)} onValueChange={v => resizeWidget(globalIdx, Number(v))}>
                        <SelectTrigger className="h-6 w-16 text-xs border-0 bg-transparent">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="3">Small</SelectItem>
                          <SelectItem value="4">Medium</SelectItem>
                          <SelectItem value="6">Large</SelectItem>
                          <SelectItem value="8">XL</SelectItem>
                          <SelectItem value="12">Full</SelectItem>
                        </SelectContent>
                      </Select>
                      <button onClick={() => removeWidget(globalIdx)} className="p-1 hover:bg-destructive/20 rounded text-muted-foreground hover:text-destructive" title="Remove">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                  <div className={`h-full ${editMode ? "ring-1 ring-primary/30 rounded-lg" : ""}`}>
                    <WidgetRenderer widgetType={w.widget_type} config={w.config} data={dashData} />
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
