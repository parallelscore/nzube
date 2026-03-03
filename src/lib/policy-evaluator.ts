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
      const isPublic = config.public_access === true || config.public === true;
      const hasBadCidr = JSON.stringify(config).includes("0.0.0.0/0");
      if (isPublic || hasBadCidr) {
        result = "fail";
        reasoning = `Resource has public access enabled or allows 0.0.0.0/0 ingress. Policy requires no public access.`;
      } else {
        reasoning = `Resource does not have public access. Policy passes.`;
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
      const timeout = config.timeout as number | undefined;
      if (timeout && timeout > parseInt(value)) {
        result = "fail";
        reasoning = `Value ${timeout} exceeds maximum limit of ${value}.`;
      } else {
        reasoning = `Value is within the allowed limit of ${value}.`;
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
