import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Json } from "@/integrations/supabase/types";
import { DASHBOARD_PRESETS, type WidgetDefinition, type WidgetType, type PresetDashboard } from "@/lib/dashboard-presets";
import { toast } from "sonner";

export interface DashboardConfig {
  id: string;
  user_id: string;
  name: string;
  is_default: boolean;
  layout: any;
  created_at: string;
  updated_at: string;
}

export interface DashboardWidget {
  id: string;
  dashboard_id: string;
  widget_type: WidgetType;
  position: { row: number; col: number; width: number; height: number };
  config: Record<string, any>;
  created_at: string;
}

export function useDashboardConfig() {
  const [dashboards, setDashboards] = useState<DashboardConfig[]>([]);
  const [activeDashboard, setActiveDashboard] = useState<DashboardConfig | null>(null);
  const [widgets, setWidgets] = useState<DashboardWidget[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const fetchDashboards = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("dashboard_configs")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at");
    
    const configs = (data || []) as DashboardConfig[];
    setDashboards(configs);

    if (configs.length === 0) {
      // Create default Platform Engineering preset
      const preset = DASHBOARD_PRESETS[1]; // Platform Engineering
      await createDashboardFromPreset(preset, true);
      return;
    }

    const defaultDb = configs.find(d => d.is_default) || configs[0];
    setActiveDashboard(defaultDb);
    await fetchWidgets(defaultDb.id);
    setLoading(false);
  }, [user]);

  const fetchWidgets = async (dashboardId: string) => {
    const { data } = await supabase
      .from("dashboard_widgets")
      .select("*")
      .eq("dashboard_id", dashboardId);
    
    setWidgets((data || []).map(w => ({
      ...w,
      widget_type: w.widget_type as WidgetType,
      position: w.position as any,
      config: w.config as Record<string, any>,
    })));
  };

  const createDashboardFromPreset = async (preset: PresetDashboard, isDefault = false) => {
    if (!user) return;
    const { data: newDash, error } = await supabase
      .from("dashboard_configs")
      .insert({ user_id: user.id, name: preset.name, is_default: isDefault, layout: {} })
      .select()
      .single();
    
    if (error || !newDash) {
      toast.error("Failed to create dashboard");
      return;
    }

    const widgetRows = preset.widgets.map(w => ({
      dashboard_id: newDash.id,
      widget_type: w.widget_type,
      position: w.position as unknown as Json,
      config: w.config as unknown as Json,
    }));

    await supabase.from("dashboard_widgets").insert(widgetRows);
    await fetchDashboards();
  };

  const createEmptyDashboard = async (name: string) => {
    if (!user) return;
    const { data, error } = await supabase
      .from("dashboard_configs")
      .insert({ user_id: user.id, name, is_default: false, layout: {} })
      .select()
      .single();
    
    if (error) { toast.error("Failed to create dashboard"); return; }
    await fetchDashboards();
    return data as DashboardConfig;
  };

  const switchDashboard = async (id: string) => {
    const db = dashboards.find(d => d.id === id);
    if (db) {
      setActiveDashboard(db);
      await fetchWidgets(db.id);
    }
  };

  const setDefault = async (id: string) => {
    if (!user) return;
    // Unset all defaults
    await supabase.from("dashboard_configs").update({ is_default: false }).eq("user_id", user.id);
    await supabase.from("dashboard_configs").update({ is_default: true }).eq("id", id);
    await fetchDashboards();
  };

  const deleteDashboard = async (id: string) => {
    await supabase.from("dashboard_configs").delete().eq("id", id);
    await fetchDashboards();
    toast.success("Dashboard deleted");
  };

  const duplicateDashboard = async (id: string) => {
    const src = dashboards.find(d => d.id === id);
    if (!src || !user) return;
    const { data: newDash } = await supabase
      .from("dashboard_configs")
      .insert({ user_id: user.id, name: `${src.name} (Copy)`, is_default: false, layout: src.layout })
      .select()
      .single();
    
    if (!newDash) return;
    // Copy widgets
    const { data: srcWidgets } = await supabase.from("dashboard_widgets").select("*").eq("dashboard_id", id);
    if (srcWidgets && srcWidgets.length > 0) {
      const copies = srcWidgets.map(w => ({
        dashboard_id: newDash.id,
        widget_type: w.widget_type,
        position: w.position,
        config: w.config,
      }));
      await supabase.from("dashboard_widgets").insert(copies);
    }
    await fetchDashboards();
    toast.success("Dashboard duplicated");
  };

  const saveWidgets = async (dashboardId: string, newWidgets: WidgetDefinition[]) => {
    // Delete existing
    await supabase.from("dashboard_widgets").delete().eq("dashboard_id", dashboardId);
    // Insert new
    if (newWidgets.length > 0) {
      const rows = newWidgets.map(w => ({
        dashboard_id: dashboardId,
        widget_type: w.widget_type,
        position: w.position as unknown as Json,
        config: w.config as unknown as Json,
      }));
      await supabase.from("dashboard_widgets").insert(rows);
    }
    await fetchWidgets(dashboardId);
    toast.success("Dashboard saved");
  };

  useEffect(() => { fetchDashboards(); }, [fetchDashboards]);

  return {
    dashboards,
    activeDashboard,
    widgets,
    loading,
    switchDashboard,
    setDefault,
    deleteDashboard,
    duplicateDashboard,
    createDashboardFromPreset,
    createEmptyDashboard,
    saveWidgets,
    fetchWidgets,
  };
}
