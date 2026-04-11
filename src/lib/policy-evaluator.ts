import type { Database } from "@/integrations/supabase/types";
import {
  type DynamicRuleLogic,
  isExpressionRule,
  evaluateDynamicRule,
  legacyToExpressions,
  evaluateExpression,
} from "./policy-expression-engine";

type Policy = Database["public"]["Tables"]["policies"]["Row"];

export interface EvaluationResult {
  policyId: string;
  policyName: string;
  policySeverity: string;
  result: "pass" | "fail" | "warning";
  reasoning: string;
}

/**
 * Evaluate a policy against a resource config using the dynamic expression engine.
 * Maintains full backward compatibility with legacy condition-based rules.
 */
export function evaluatePolicy(
  policy: Policy,
  resourceType: string,
  config: Record<string, unknown>
): EvaluationResult {
  const rule = policy.rule_logic as unknown as DynamicRuleLogic | null;

  if (!rule) {
    return {
      policyId: policy.id,
      policyName: policy.name,
      policySeverity: policy.severity,
      result: "pass",
      reasoning: "No rule logic defined — policy passes by default.",
    };
  }

  // Resource type filter
  if (rule.resource_type && rule.resource_type !== resourceType) {
    return {
      policyId: policy.id,
      policyName: policy.name,
      policySeverity: policy.severity,
      result: "pass",
      reasoning: `Policy targets ${rule.resource_type}, not applicable to ${resourceType}.`,
    };
  }

  // New expression-based evaluation
  if (isExpressionRule(rule)) {
    const { passed, reasoning } = evaluateDynamicRule(rule, resourceType, config);
    return {
      policyId: policy.id,
      policyName: policy.name,
      policySeverity: policy.severity,
      result: passed ? "pass" : "fail",
      reasoning,
    };
  }

  // Legacy condition-based: convert to expressions and evaluate
  if (rule.condition) {
    const expressions = legacyToExpressions(rule);
    
    // Special handling for complex legacy conditions that can't be trivially converted
    if (rule.condition === "max_instance_size") {
      return evaluateLegacyMaxInstanceSize(policy, config, rule.value);
    }
    
    if (rule.condition === "must_not_be_public") {
      return evaluateLegacyPublicAccess(policy, config);
    }

    if (expressions.length > 0) {
      // For legacy AND-style conditions, all must pass
      const results = expressions.map(expr => evaluateExpression(config, expr));
      
      // Legacy conditions like must_have_branch_protection use OR logic (any protection = pass)
      const isOrLogic = ["must_have_branch_protection"].includes(rule.condition);
      const passed = isOrLogic 
        ? results.some(r => r.passed)
        : results.every(r => r.passed);
      
      const failed = results.filter(r => !r.passed);
      const reasoning = passed
        ? `Policy "${rule.condition}" passed. All constraints satisfied.`
        : `Policy "${rule.condition}" failed. ${failed.map(r => `${r.field} ${r.operator} ${JSON.stringify(r.expected)} but got ${JSON.stringify(r.actual)}`).join("; ")}`;
      
      return {
        policyId: policy.id,
        policyName: policy.name,
        policySeverity: policy.severity,
        result: passed ? "pass" : "fail",
        reasoning,
      };
    }
  }

  return {
    policyId: policy.id,
    policyName: policy.name,
    policySeverity: policy.severity,
    result: "pass",
    reasoning: `Condition "${rule.condition}" evaluated. No specific violation found.`,
  };
}

// ── Legacy special cases that need custom logic ──

function evaluateLegacyMaxInstanceSize(
  policy: Policy,
  config: Record<string, unknown>,
  maxAllowed?: string
): EvaluationResult {
  const INSTANCE_SIZES: Record<string, number> = {
    "t3.nano": 1, "t3.micro": 2, "t3.small": 3, "t3.medium": 4, "t3.large": 5, "t3.xlarge": 6, "t3.2xlarge": 7,
    "m5.large": 10, "m5.xlarge": 11, "m5.2xlarge": 12, "m5.4xlarge": 13,
    "c5.large": 10, "c5.xlarge": 11, "c5.2xlarge": 12, "c5.4xlarge": 13,
    "r5.large": 10, "r5.xlarge": 11, "r5.2xlarge": 12,
    "db.t3.micro": 2, "db.t3.small": 3, "db.t3.medium": 4, "db.t3.large": 5,
    "db.r5.large": 10, "db.r5.xlarge": 11, "db.r5.2xlarge": 12,
  };
  
  const instanceType = (config.instance_type || config.instance_class) as string | undefined;
  const actualRank = instanceType ? INSTANCE_SIZES[instanceType] ?? null : null;
  const maxRank = maxAllowed ? INSTANCE_SIZES[maxAllowed] ?? null : null;

  let result: "pass" | "fail" | "warning" = "pass";
  let reasoning: string;

  if (!instanceType) {
    reasoning = `No instance_type specified. Size limit policy not applicable.`;
  } else if (actualRank !== null && maxRank !== null) {
    if (actualRank > maxRank) {
      result = "fail";
      reasoning = `Instance type "${instanceType}" (rank ${actualRank}) exceeds maximum allowed "${maxAllowed}" (rank ${maxRank}).`;
    } else {
      reasoning = `Instance type "${instanceType}" is within the allowed limit of "${maxAllowed}".`;
    }
  } else {
    result = "warning";
    reasoning = `Could not rank instance type "${instanceType}" against limit "${maxAllowed}". Manual review recommended.`;
  }

  return { policyId: policy.id, policyName: policy.name, policySeverity: policy.severity, result, reasoning };
}

function evaluateLegacyPublicAccess(
  policy: Policy,
  config: Record<string, unknown>
): EvaluationResult {
  const isPublic = config.public_access === true || config.public === true || config.publicly_accessible === true;
  const hasBadCidr = JSON.stringify(config).includes("0.0.0.0/0");
  
  if (isPublic || hasBadCidr) {
    return {
      policyId: policy.id, policyName: policy.name, policySeverity: policy.severity,
      result: "fail",
      reasoning: `Resource has public access enabled (public_access/publicly_accessible=true or 0.0.0.0/0 ingress detected).`,
    };
  }
  return {
    policyId: policy.id, policyName: policy.name, policySeverity: policy.severity,
    result: "pass",
    reasoning: `No public access detected. Policy passes.`,
  };
}

// ── Risk classification and routing (unchanged) ──

export function classifyRisk(results: EvaluationResult[]): "low" | "medium" | "high" {
  const hasCriticalFail = results.some(r => r.result === "fail" && r.policySeverity === "critical");
  const hasHighFail = results.some(r => r.result === "fail" && r.policySeverity === "high");
  if (hasCriticalFail) return "high";
  if (hasHighFail) return "medium";
  return "low";
}

export function recommendRouting(risk: string, failCount: number): string {
  if (risk === "high" || failCount > 2) return "Block";
  if (risk === "medium" || failCount > 0) return "Flag for Review";
  return "Auto-approve";
}

export function adjustRiskForEnvironment(
  risk: "low" | "medium" | "high",
  criticality: "critical" | "high" | "medium" | "low" | null
): "low" | "medium" | "high" {
  if (!criticality) return risk;
  const levels: ("low" | "medium" | "high")[] = ["low", "medium", "high"];
  const idx = levels.indexOf(risk);
  if (criticality === "critical" || criticality === "high") {
    return levels[Math.min(idx + 1, 2)];
  }
  if (criticality === "low") {
    return levels[Math.max(idx - 1, 0)];
  }
  return risk;
}

// ── Policy Mesh: Cross-Environment Inheritance (unchanged) ──

interface EnvironmentNode {
  id: string;
  parent_environment_id: string | null;
  criticality: "critical" | "high" | "medium" | "low";
}

interface InheritablePolicy {
  id: string;
  name: string;
  tier: "safety" | "compliance" | "culture";
  applicable_environments: string[] | null;
  [key: string]: unknown;
}

export function resolveInheritedPolicies(
  targetEnvironmentId: string,
  allEnvironments: EnvironmentNode[],
  allPolicies: InheritablePolicy[]
): InheritablePolicy[] {
  const chain: string[] = [];
  let currentId: string | null = targetEnvironmentId;
  const visited = new Set<string>();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    chain.push(currentId);
    const env = allEnvironments.find((e) => e.id === currentId);
    currentId = env?.parent_environment_id || null;
  }

  const safetyPolicies = new Map<string, InheritablePolicy>();
  const compliancePolicies = new Map<string, InheritablePolicy>();

  for (const envId of [...chain].reverse()) {
    const envPolicies = allPolicies.filter(
      (p) => !p.applicable_environments || p.applicable_environments.length === 0 || p.applicable_environments.includes(envId)
    );
    for (const policy of envPolicies) {
      if (policy.tier === "safety") safetyPolicies.set(policy.id, policy);
      else if (policy.tier === "compliance") compliancePolicies.set(policy.id, policy);
    }
  }

  const cultureByName = new Map<string, InheritablePolicy>();
  for (const envId of chain) {
    const envPolicies = allPolicies.filter(
      (p) => p.tier === "culture" && (!p.applicable_environments || p.applicable_environments.length === 0 || p.applicable_environments.includes(envId))
    );
    for (const policy of envPolicies) {
      cultureByName.set(policy.name, policy);
    }
  }

  return [...safetyPolicies.values(), ...compliancePolicies.values(), ...cultureByName.values()];
}

export function getEnvironmentAncestors(
  environmentId: string,
  allEnvironments: EnvironmentNode[]
): EnvironmentNode[] {
  const chain: EnvironmentNode[] = [];
  let currentId: string | null = environmentId;
  const visited = new Set<string>();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const env = allEnvironments.find((e) => e.id === currentId);
    if (env) {
      chain.push(env);
      currentId = env.parent_environment_id;
    } else break;
  }

  return chain;
}
