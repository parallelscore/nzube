import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

async function fetchReportData(startDate: Date, endDate: Date) {
  const start = format(startDate, "yyyy-MM-dd");
  const end = format(endDate, "yyyy-MM-dd'T'23:59:59");

  const [crRes, polRes, agentRes, evalRes, auditRes] = await Promise.all([
    supabase.from("change_requests").select("*").gte("created_at", start).lte("created_at", end).order("created_at", { ascending: false }),
    supabase.from("policies").select("*"),
    supabase.from("agents").select("*"),
    supabase.from("policy_evaluations").select("*, policies(name, tier, severity)").gte("evaluated_at", start).lte("evaluated_at", end),
    supabase.from("audit_log").select("*").gte("timestamp", start).lte("timestamp", end).order("timestamp", { ascending: false }).limit(500),
  ]);

  return {
    changeRequests: crRes.data || [],
    policies: polRes.data || [],
    agents: agentRes.data || [],
    evaluations: evalRes.data || [],
    auditLog: auditRes.data || [],
  };
}

function buildHeader(templateTitle: string, startDate: Date, endDate: Date, userEmail: string) {
  return {
    title: `IntentOS Governance Report — ${templateTitle}`,
    organization: "Acme Corp",
    period: `${format(startDate, "MMM d, yyyy")} to ${format(endDate, "MMM d, yyyy")}`,
    generatedAt: format(new Date(), "MMM d, yyyy 'at' h:mm a"),
    generatedBy: userEmail,
  };
}

function buildExecutiveSummary(crs: any[], evals: any[]) {
  const total = crs.length;
  const evaluated = crs.filter(cr => evals.some((e: any) => e.change_request_id === cr.id)).length;
  const autoApproved = crs.filter(cr => cr.status === "auto_approved").length;
  const manualReviewed = crs.filter(cr => cr.reviewed_by).length;
  const blockedRejected = crs.filter(cr => cr.status === "blocked" || cr.status === "rejected").length;
  const violations = evals.filter((e: any) => e.result === "fail").length;

  return {
    "Total Change Requests": total,
    "Policy Evaluated": total > 0 ? `${Math.round((evaluated / total) * 100)}%` : "0%",
    "Auto-Approval Rate": total > 0 ? `${Math.round((autoApproved / total) * 100)}%` : "0%",
    "Manual Review Rate": total > 0 ? `${Math.round((manualReviewed / total) * 100)}%` : "0%",
    "Blocked/Rejected": blockedRejected,
    "Violations Detected": violations,
  };
}

function buildPolicyFramework(policies: any[]) {
  return policies
    .filter(p => p.status === "active")
    .map(p => ({
      name: p.name,
      tier: p.tier,
      severity: p.severity,
      status: p.status,
      environments: p.applicable_environments?.length ? `${p.applicable_environments.length} env(s)` : "All",
    }));
}

function buildChangeEvidence(crs: any[]) {
  return crs.map(cr => ({
    title: cr.title,
    source: cr.source === "agent" ? (cr.agent_name || "Agent") : "Manual",
    riskLevel: cr.risk_level,
    status: cr.status,
    date: format(new Date(cr.created_at), "MMM d, yyyy HH:mm"),
  }));
}

function buildAgentGovernance(agents: any[]) {
  return agents.map(a => ({
    name: a.name,
    trustLevel: a.trust_level,
    trustScore: a.trust_score ?? 50,
    totalRequests: a.total_requests,
    approvalRate: a.total_requests > 0 ? Math.round((a.total_approved / a.total_requests) * 100) : 0,
    violations: a.total_violations,
  }));
}

function buildAuditSummary(auditLog: any[]) {
  const eventsByCategory: Record<string, number> = {};
  auditLog.forEach(e => {
    const cat = e.action.split("_").slice(0, -1).join("_") || e.action;
    eventsByCategory[cat] = (eventsByCategory[cat] || 0) + 1;
  });

  const significantActions = ["change_request_blocked", "change_request_rejected", "agent_suspended", "agent_trust_changed", "policy_created", "policy_deleted"];
  const significant = auditLog
    .filter(e => significantActions.includes(e.action))
    .slice(0, 10)
    .map(e => ({
      timestamp: format(new Date(e.timestamp), "MMM d HH:mm"),
      action: e.action,
      actor: e.actor_type === "system" ? "System" : e.actor_id?.slice(0, 8) || "Unknown",
    }));

  return {
    totalEvents: auditLog.length,
    eventsByCategory,
    significantEvents: significant.length > 0 ? significant : auditLog.slice(0, 10).map(e => ({
      timestamp: format(new Date(e.timestamp), "MMM d HH:mm"),
      action: e.action,
      actor: e.actor_type === "system" ? "System" : e.actor_id?.slice(0, 8) || "Unknown",
    })),
  };
}

function buildComplianceStatement(crs: any[], evals: any[], policies: any[]) {
  const total = crs.length;
  const evaluated = crs.filter(cr => evals.some((e: any) => e.change_request_id === cr.id)).length;
  const evalPercent = total > 0 ? Math.round((evaluated / total) * 100) : 0;
  const activePolicies = policies.filter(p => p.status === "active").length;
  const violations = evals.filter((e: any) => e.result === "fail").length;
  const blocked = crs.filter(cr => cr.status === "blocked").length;

  return `During the reporting period, ${evalPercent}% of all infrastructure changes were evaluated against ${activePolicies} active governance policies prior to execution. ${violations} policy violations were detected and ${blocked} were blocked before execution. All autonomous agent actions were logged in an immutable audit trail with full reasoning traces.`;
}

export async function generateSOC2Report(startDate: Date, endDate: Date, userEmail: string) {
  const { changeRequests, policies, agents, evaluations, auditLog } = await fetchReportData(startDate, endDate);

  return {
    header: buildHeader("SOC2 Change Management Evidence", startDate, endDate, userEmail),
    executiveSummary: buildExecutiveSummary(changeRequests, evaluations),
    policyFramework: buildPolicyFramework(policies),
    changeEvidence: buildChangeEvidence(changeRequests),
    agentGovernance: buildAgentGovernance(agents),
    auditSummary: buildAuditSummary(auditLog),
    complianceStatement: buildComplianceStatement(changeRequests, evaluations, policies),
  };
}

export async function generateISO27001Report(startDate: Date, endDate: Date, userEmail: string) {
  const { changeRequests, policies, agents, evaluations, auditLog } = await fetchReportData(startDate, endDate);

  return {
    header: buildHeader("ISO 27001 Access Control Evidence", startDate, endDate, userEmail),
    executiveSummary: buildExecutiveSummary(changeRequests, evaluations),
    policyFramework: buildPolicyFramework(policies),
    changeEvidence: buildChangeEvidence(changeRequests),
    agentGovernance: buildAgentGovernance(agents),
    auditSummary: buildAuditSummary(auditLog),
    complianceStatement: buildComplianceStatement(changeRequests, evaluations, policies),
  };
}

export async function generateCustomReport(startDate: Date, endDate: Date, userEmail: string) {
  const { changeRequests, policies, agents, evaluations, auditLog } = await fetchReportData(startDate, endDate);

  return {
    header: buildHeader("Custom Governance Report", startDate, endDate, userEmail),
    executiveSummary: buildExecutiveSummary(changeRequests, evaluations),
    policyFramework: buildPolicyFramework(policies),
    changeEvidence: buildChangeEvidence(changeRequests),
    agentGovernance: buildAgentGovernance(agents),
    auditSummary: buildAuditSummary(auditLog),
    complianceStatement: buildComplianceStatement(changeRequests, evaluations, policies),
  };
}
