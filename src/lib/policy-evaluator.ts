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
