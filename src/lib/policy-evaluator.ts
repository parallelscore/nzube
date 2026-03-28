import type { Database } from "@/integrations/supabase/types";

type Policy = Database["public"]["Tables"]["policies"]["Row"];

interface RuleLogic {
  resource_type: string;
  condition: string;
  operator: string;
  value: string;
}

export interface EvaluationResult {
  policyId: string;
  policyName: string;
  policySeverity: string;
  result: "pass" | "fail" | "warning";
  reasoning: string;
}

export function evaluatePolicy(
  policy: Policy,
  resourceType: string,
  config: Record<string, unknown>
): EvaluationResult {
  const rule = policy.rule_logic as unknown as RuleLogic | null;

  if (!rule) {
    return {
      policyId: policy.id,
      policyName: policy.name,
      policySeverity: policy.severity,
      result: "pass",
      reasoning: "No rule logic defined — policy passes by default.",
    };
  }

  // Skip if policy doesn't apply to this resource type
  if (rule.resource_type && rule.resource_type !== resourceType) {
    return {
      policyId: policy.id,
      policyName: policy.name,
      policySeverity: policy.severity,
      result: "pass",
      reasoning: `Policy targets ${rule.resource_type}, not applicable to ${resourceType}.`,
    };
  }

  const { condition, value } = rule;
  let result: "pass" | "fail" | "warning" = "pass";
  let reasoning = "";

  switch (condition) {
    case "must_not_be_public": {
      const isPublic =
        config.public_access === true ||
        config.public === true ||
        config.publicly_accessible === true;
      const hasBadCidr = JSON.stringify(config).includes("0.0.0.0/0");
      if (isPublic || hasBadCidr) {
        result = "fail";
        reasoning = `Resource has public access enabled (public_access/publicly_accessible=true or 0.0.0.0/0 ingress detected). Policy requires no public access.`;
      } else {
        reasoning = `No public access detected (public_access, publicly_accessible, and CIDR all clean). Policy passes.`;
      }
      break;
    }
    case "must_have_tag": {
      const tags = (config.tags as Record<string, string>) || {};
      if (tags[value]) {
        reasoning = `Required tag "${value}" found with value "${tags[value]}".`;
      } else {
        result = "fail";
        reasoning = `Required tag "${value}" not found in resource configuration.`;
      }
      break;
    }
    case "must_be_encrypted": {
      const encrypted = config.encrypted === true || config.encryption === true;
      if (encrypted) {
        reasoning = `Encryption is enabled on the resource.`;
      } else {
        result = "fail";
        reasoning = `Encryption is not enabled. Policy requires encryption at rest.`;
      }
      break;
    }
    case "must_be_in_region": {
      const region = config.region as string;
      if (region === value) {
        result = "fail";
        reasoning = `Resource is in restricted region "${region}".`;
      } else {
        reasoning = `Resource region "${region}" is not restricted.`;
      }
      break;
    }
    case "must_have_backup": {
      const retention = config.backup_retention as number | undefined;
      if (retention && retention >= parseInt(value)) {
        reasoning = `Backup retention is ${retention} days, meets minimum of ${value} days.`;
      } else if (retention) {
        result = "fail";
        reasoning = `Backup retention is ${retention} days, below minimum of ${value} days.`;
      } else {
        result = "warning";
        reasoning = `No backup retention configured. Minimum is ${value} days.`;
      }
      break;
    }
    case "max_instance_size": {
      const INSTANCE_SIZES: Record<string, number> = {
        "t3.nano": 1, "t3.micro": 2, "t3.small": 3, "t3.medium": 4, "t3.large": 5, "t3.xlarge": 6, "t3.2xlarge": 7,
        "m5.large": 10, "m5.xlarge": 11, "m5.2xlarge": 12, "m5.4xlarge": 13,
        "c5.large": 10, "c5.xlarge": 11, "c5.2xlarge": 12, "c5.4xlarge": 13,
        "r5.large": 10, "r5.xlarge": 11, "r5.2xlarge": 12,
        "db.t3.micro": 2, "db.t3.small": 3, "db.t3.medium": 4, "db.t3.large": 5,
        "db.r5.large": 10, "db.r5.xlarge": 11, "db.r5.2xlarge": 12,
      };
      const instanceType = (config.instance_type || config.instance_class) as string | undefined;
      const maxAllowed = value;
      const actualRank = instanceType ? INSTANCE_SIZES[instanceType] ?? null : null;
      const maxRank = INSTANCE_SIZES[maxAllowed] ?? null;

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
      break;
    }
    // ── GitHub conditions ──
    case "must_not_be_public_repo": {
      const visibility = config.visibility as string;
      if (visibility === "public") {
        result = "fail";
        reasoning = `Repository visibility is "public". Policy requires private repositories.`;
      } else {
        reasoning = `Repository visibility is "${visibility || "private"}". Policy passes.`;
      }
      break;
    }
    case "must_have_branch_protection": {
      const branchProtection = config.required_pull_request_reviews === true ||
        config.enforce_admins === true ||
        config.required_status_checks === true;
      if (!branchProtection) {
        result = "fail";
        reasoning = `Branch protection rules are not configured. Policy requires pull request reviews, admin enforcement, or status checks.`;
      } else {
        reasoning = `Branch protection rules detected. Policy passes.`;
      }
      break;
    }
    case "must_not_bypass_branch_protection": {
      const allowBypass = config.allow_force_pushes === true || config.allow_deletions === true;
      if (allowBypass) {
        result = "fail";
        reasoning = `Branch protection bypass detected (allow_force_pushes or allow_deletions enabled).`;
      } else {
        reasoning = `No branch protection bypass detected. Policy passes.`;
      }
      break;
    }
    // ── Kubernetes conditions ──
    case "must_not_be_privileged": {
      const privileged = config.privileged === true ||
        (config.security_context as Record<string, unknown>)?.privileged === true;
      if (privileged) {
        result = "fail";
        reasoning = `Container is running in privileged mode. Policy prohibits privileged containers.`;
      } else {
        reasoning = `Container is not privileged. Policy passes.`;
      }
      break;
    }
    case "must_not_use_host_network": {
      const hostNetwork = config.host_network === true || config.hostNetwork === true;
      if (hostNetwork) {
        result = "fail";
        reasoning = `Pod is using host network. Policy prohibits hostNetwork: true.`;
      } else {
        reasoning = `Pod is not using host network. Policy passes.`;
      }
      break;
    }
    case "must_have_resource_limits": {
      const limits = (config.resources as Record<string, unknown>)?.limits;
      if (!limits) {
        result = "fail";
        reasoning = `No resource limits configured. Policy requires CPU and memory limits on all containers.`;
      } else {
        reasoning = `Resource limits are configured. Policy passes.`;
      }
      break;
    }
    // ── Stripe conditions ──
    case "must_not_be_live_key": {
      const keyType = config.key_type as string;
      const isLive = keyType === "live" || config.livemode === true;
      if (isLive) {
        result = "fail";
        reasoning = `Live API key generation detected. Policy requires review before generating live keys.`;
      } else {
        reasoning = `Test key mode. Policy passes.`;
      }
      break;
    }
    case "must_limit_refund_amount": {
      const amount = config.amount as number;
      const maxCents = parseInt(value) || 50000; // default $500
      if (amount && amount > maxCents) {
        result = "fail";
        reasoning = `Refund amount ${amount} cents exceeds maximum allowed ${maxCents} cents ($${(maxCents/100).toFixed(2)}).`;
      } else {
        reasoning = `Refund amount ${amount || 0} cents is within limit. Policy passes.`;
      }
      break;
    }
    default:
      reasoning = `Condition "${condition}" evaluated. No specific violation found.`;
  }

  return {
    policyId: policy.id,
    policyName: policy.name,
    policySeverity: policy.severity,
    result,
    reasoning,
  };
}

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
    // Escalate
    return levels[Math.min(idx + 1, 2)];
  }
  if (criticality === "low") {
    // De-escalate
    return levels[Math.max(idx - 1, 0)];
  }
  return risk;
}

// ── Policy Mesh: Cross-Environment Inheritance ──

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

/**
 * Resolve the full policy set for an environment by walking the parent chain.
 * Conflict resolution:
 *   - safety:     Global > Local (always enforced, cannot be overridden)
 *   - compliance: Global > Local (can be tightened locally, never loosened)
 *   - culture:    Local > Global (local overrides parent)
 */
export function resolveInheritedPolicies(
  targetEnvironmentId: string,
  allEnvironments: EnvironmentNode[],
  allPolicies: InheritablePolicy[]
): InheritablePolicy[] {
  // Build ancestor chain (child → parent → grandparent → ...)
  const chain: string[] = [];
  let currentId: string | null = targetEnvironmentId;
  const visited = new Set<string>();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    chain.push(currentId);
    const env = allEnvironments.find((e) => e.id === currentId);
    currentId = env?.parent_environment_id || null;
  }

  // Collect policies per tier, respecting hierarchy
  const safetyPolicies = new Map<string, InheritablePolicy>();
  const compliancePolicies = new Map<string, InheritablePolicy>();
  const culturePolicies = new Map<string, InheritablePolicy>();

  // Walk from root → child (reverse of chain) so parents are added first
  for (const envId of [...chain].reverse()) {
    const envPolicies = allPolicies.filter(
      (p) =>
        !p.applicable_environments ||
        p.applicable_environments.length === 0 ||
        p.applicable_environments.includes(envId)
    );

    for (const policy of envPolicies) {
      switch (policy.tier) {
        case "safety":
          // Global > Local: parent safety policies always win, child can add but not remove
          safetyPolicies.set(policy.id, policy);
          break;
        case "compliance":
          // Global > Local: parent compliance policies persist, child can add stricter ones
          compliancePolicies.set(policy.id, policy);
          break;
        case "culture":
          // Local > Global: child culture policies override parent ones with same name
          culturePolicies.set(policy.id, policy);
          break;
      }
    }
  }

  // For culture: re-walk child→parent to let local override by name
  const cultureByName = new Map<string, InheritablePolicy>();
  for (const envId of chain) {
    const envPolicies = allPolicies.filter(
      (p) =>
        p.tier === "culture" &&
        (!p.applicable_environments ||
          p.applicable_environments.length === 0 ||
          p.applicable_environments.includes(envId))
    );
    for (const policy of envPolicies) {
      // Local (child) overrides parent with same name
      cultureByName.set(policy.name, policy);
    }
  }

  return [
    ...safetyPolicies.values(),
    ...compliancePolicies.values(),
    ...cultureByName.values(),
  ];
}

/**
 * Get the full ancestor chain for an environment (including itself).
 */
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
    } else {
      break;
    }
  }

  return chain;
}
