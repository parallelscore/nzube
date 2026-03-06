export type WidgetType =
  | "total_change_requests"
  | "auto_approval_rate"
  | "policy_violations_caught"
  | "avg_review_time"
  | "days_since_critical_violation"
  | "active_agents_count"
  | "safety_adherence_rate"
  | "compliance_adherence_rate"
  | "pending_approvals_count"
  | "changes_over_time"
  | "policy_violations_by_type"
  | "agent_performance_comparison"
  | "risk_distribution"
  | "evaluation_outcomes_trend"
  | "recent_activity"
  | "pending_reviews"
  | "agent_alerts"
  | "recent_policy_changes"
  | "top_violated_policies"
  | "policy_health_score"
  | "compliance_summary"
  | "quick_actions"
  | "shadow_alerts";

export interface WidgetPosition {
  row: number;
  col: number;
  width: number;
  height: number;
}

export interface WidgetDefinition {
  id?: string;
  widget_type: WidgetType;
  position: WidgetPosition;
  config: Record<string, any>;
}

export interface WidgetMeta {
  type: WidgetType;
  label: string;
  category: "metric" | "chart" | "list" | "special";
  description: string;
  defaultWidth: number;
  defaultHeight: number;
}

export const WIDGET_CATALOG: WidgetMeta[] = [
  // Metrics
  { type: "total_change_requests", label: "Change Requests", category: "metric", description: "Total change requests count", defaultWidth: 3, defaultHeight: 1 },
  { type: "auto_approval_rate", label: "Auto-Approval Rate", category: "metric", description: "Percentage auto-approved", defaultWidth: 3, defaultHeight: 1 },
  { type: "policy_violations_caught", label: "Violations Caught", category: "metric", description: "Blocked + rejected count", defaultWidth: 3, defaultHeight: 1 },
  { type: "avg_review_time", label: "Avg Review Time", category: "metric", description: "Average human review duration", defaultWidth: 3, defaultHeight: 1 },
  { type: "days_since_critical_violation", label: "Days Since Violation", category: "metric", description: "Days since last critical violation", defaultWidth: 3, defaultHeight: 1 },
  { type: "active_agents_count", label: "Active Agents", category: "metric", description: "Currently active agent count", defaultWidth: 3, defaultHeight: 1 },
  { type: "safety_adherence_rate", label: "Safety Adherence", category: "metric", description: "Tier 1 safety policy pass rate", defaultWidth: 3, defaultHeight: 1 },
  { type: "compliance_adherence_rate", label: "Compliance Adherence", category: "metric", description: "Tier 2 compliance pass rate", defaultWidth: 3, defaultHeight: 1 },
  { type: "pending_approvals_count", label: "Pending Approvals", category: "metric", description: "Requests awaiting your approval", defaultWidth: 3, defaultHeight: 1 },
  // Charts
  { type: "changes_over_time", label: "Changes Over Time", category: "chart", description: "Line chart of change request trends", defaultWidth: 6, defaultHeight: 2 },
  { type: "policy_violations_by_type", label: "Violations by Policy", category: "chart", description: "Bar chart of most-violated policies", defaultWidth: 6, defaultHeight: 2 },
  { type: "agent_performance_comparison", label: "Agent Performance", category: "chart", description: "Approval rates across agents", defaultWidth: 6, defaultHeight: 2 },
  { type: "risk_distribution", label: "Risk Distribution", category: "chart", description: "Pie chart of risk levels", defaultWidth: 4, defaultHeight: 2 },
  { type: "evaluation_outcomes_trend", label: "Evaluation Trends", category: "chart", description: "Pass/fail/warning over time", defaultWidth: 6, defaultHeight: 2 },
  // Lists
  { type: "recent_activity", label: "Recent Activity", category: "list", description: "Latest change requests feed", defaultWidth: 6, defaultHeight: 2 },
  { type: "pending_reviews", label: "Pending Reviews", category: "list", description: "Items awaiting your approval", defaultWidth: 6, defaultHeight: 2 },
  { type: "agent_alerts", label: "Agent Alerts", category: "list", description: "Agents needing attention", defaultWidth: 6, defaultHeight: 2 },
  { type: "recent_policy_changes", label: "Recent Policy Changes", category: "list", description: "Latest policy modifications", defaultWidth: 6, defaultHeight: 2 },
  { type: "top_violated_policies", label: "Top Violated Policies", category: "list", description: "Most frequently failing policies", defaultWidth: 6, defaultHeight: 2 },
  { type: "shadow_alerts", label: "Shadow Alerts", category: "list", description: "Changes that WOULD have been blocked in shadow mode", defaultWidth: 6, defaultHeight: 2 },
  // Special
  { type: "policy_health_score", label: "Policy Health", category: "special", description: "Overall policy health badge", defaultWidth: 4, defaultHeight: 2 },
  { type: "compliance_summary", label: "Compliance Summary", category: "special", description: "SOC2/ISO adherence snapshot", defaultWidth: 4, defaultHeight: 1 },
  { type: "quick_actions", label: "Quick Actions", category: "special", description: "Shortcut buttons for common tasks", defaultWidth: 4, defaultHeight: 1 },
];

export function getWidgetMeta(type: WidgetType): WidgetMeta {
  return WIDGET_CATALOG.find(w => w.type === type) || WIDGET_CATALOG[0];
}

export interface PresetDashboard {
  name: string;
  description: string;
  widgets: WidgetDefinition[];
}

export const DASHBOARD_PRESETS: PresetDashboard[] = [
  {
    name: "CISO View",
    description: "Security-focused overview for Chief Information Security Officers",
    widgets: [
      { widget_type: "safety_adherence_rate", position: { row: 0, col: 0, width: 3, height: 1 }, config: {} },
      { widget_type: "compliance_adherence_rate", position: { row: 0, col: 3, width: 3, height: 1 }, config: {} },
      { widget_type: "days_since_critical_violation", position: { row: 0, col: 6, width: 3, height: 1 }, config: {} },
      { widget_type: "pending_approvals_count", position: { row: 0, col: 9, width: 3, height: 1 }, config: {} },
      { widget_type: "changes_over_time", position: { row: 1, col: 0, width: 8, height: 2 }, config: {} },
      { widget_type: "risk_distribution", position: { row: 1, col: 8, width: 4, height: 2 }, config: {} },
      { widget_type: "agent_alerts", position: { row: 3, col: 0, width: 6, height: 2 }, config: {} },
      { widget_type: "top_violated_policies", position: { row: 3, col: 6, width: 6, height: 2 }, config: {} },
      { widget_type: "shadow_alerts", position: { row: 5, col: 0, width: 6, height: 2 }, config: {} },
    ],
  },
  {
    name: "Platform Engineering",
    description: "Operational view for platform and DevOps teams",
    widgets: [
      { widget_type: "total_change_requests", position: { row: 0, col: 0, width: 3, height: 1 }, config: {} },
      { widget_type: "auto_approval_rate", position: { row: 0, col: 3, width: 3, height: 1 }, config: {} },
      { widget_type: "avg_review_time", position: { row: 0, col: 6, width: 3, height: 1 }, config: {} },
      { widget_type: "active_agents_count", position: { row: 0, col: 9, width: 3, height: 1 }, config: {} },
      { widget_type: "recent_activity", position: { row: 1, col: 0, width: 6, height: 2 }, config: {} },
      { widget_type: "agent_performance_comparison", position: { row: 1, col: 6, width: 6, height: 2 }, config: {} },
      { widget_type: "quick_actions", position: { row: 3, col: 0, width: 4, height: 1 }, config: {} },
      { widget_type: "recent_policy_changes", position: { row: 3, col: 4, width: 8, height: 2 }, config: {} },
    ],
  },
  {
    name: "Compliance Officer",
    description: "Compliance and audit-focused dashboard",
    widgets: [
      { widget_type: "safety_adherence_rate", position: { row: 0, col: 0, width: 3, height: 1 }, config: {} },
      { widget_type: "compliance_adherence_rate", position: { row: 0, col: 3, width: 3, height: 1 }, config: {} },
      { widget_type: "policy_violations_caught", position: { row: 0, col: 6, width: 3, height: 1 }, config: {} },
      { widget_type: "days_since_critical_violation", position: { row: 0, col: 9, width: 3, height: 1 }, config: {} },
      { widget_type: "evaluation_outcomes_trend", position: { row: 1, col: 0, width: 8, height: 2 }, config: {} },
      { widget_type: "policy_violations_by_type", position: { row: 1, col: 8, width: 4, height: 2 }, config: {} },
      { widget_type: "compliance_summary", position: { row: 3, col: 0, width: 4, height: 1 }, config: {} },
      { widget_type: "recent_activity", position: { row: 3, col: 4, width: 8, height: 2 }, config: {} },
    ],
  },
];
