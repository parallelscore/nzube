/**
 * Dynamic Policy Expression Engine
 * 
 * Replaces hardcoded switch-case evaluation with a generic expression evaluator.
 * Supports JSONPath-like field access, comparison operators, and composable rules.
 * 
 * Rule format (stored in policy.rule_logic):
 * {
 *   resource_type: "ec2_instance",       // optional: skip if resource doesn't match
 *   expressions: [                        // array of expressions (AND by default)
 *     { field: "$.public_access", operator: "equals", value: true, negate: true },
 *     { field: "$.tags.Environment", operator: "exists" },
 *   ],
 *   logic: "AND" | "OR",                 // how to combine expressions (default: AND)
 *   
 *   // Legacy support: condition/operator/value still works
 *   condition: "must_not_be_public",
 *   operator: "equals",
 *   value: "..."
 * }
 */

export interface Expression {
  field: string;          // JSONPath-like: $.tags.Environment, $.encrypted, $.config.ingress[*].cidr
  operator: ExpressionOperator;
  value?: unknown;        // not needed for exists/not_exists
  negate?: boolean;       // invert result
}

export type ExpressionOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "not_contains"
  | "greater_than"
  | "less_than"
  | "greater_than_or_equal"
  | "less_than_or_equal"
  | "exists"
  | "not_exists"
  | "matches_regex"
  | "in"
  | "not_in"
  | "includes_any"       // array field includes any of value[]
  | "includes_all";      // array field includes all of value[]

export interface DynamicRuleLogic {
  resource_type?: string;
  expressions?: Expression[];
  logic?: "AND" | "OR";
  // Legacy fields
  condition?: string;
  operator?: string;
  value?: string;
}

interface ExpressionResult {
  passed: boolean;
  field: string;
  actual: unknown;
  expected: unknown;
  operator: string;
}

/**
 * Resolve a JSONPath-like field from a config object.
 * Supports: $.field, $.nested.field, $.array[0], $.array[*].field (returns array)
 */
export function resolveField(config: Record<string, unknown>, path: string): unknown {
  // Strip leading "$. "
  const normalized = path.startsWith("$.") ? path.slice(2) : path;
  const segments = normalized.split(".");
  
  let current: unknown = config;
  
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (current === null || current === undefined) return undefined;
    
    // Handle array wildcard: field[*]
    const wildcardMatch = seg.match(/^(.+)\[\*\]$/);
    if (wildcardMatch) {
      const arrField = wildcardMatch[1];
      const arr = (current as Record<string, unknown>)[arrField];
      if (!Array.isArray(arr)) return undefined;
      // Resolve remaining path on each element
      const remaining = segments.slice(i + 1).join(".");
      if (!remaining) return arr;
      return arr.map(item => resolveField(item as Record<string, unknown>, remaining));
    }
    
    // Handle indexed access: field[0]
    const indexMatch = seg.match(/^(.+)\[(\d+)\]$/);
    if (indexMatch) {
      const arrField = indexMatch[1];
      const idx = parseInt(indexMatch[2]);
      const arr = (current as Record<string, unknown>)[arrField];
      if (!Array.isArray(arr)) return undefined;
      current = arr[idx];
      continue;
    }
    
    current = (current as Record<string, unknown>)[seg];
  }
  
  return current;
}

/**
 * Evaluate a single expression against a config.
 */
export function evaluateExpression(
  config: Record<string, unknown>,
  expr: Expression
): ExpressionResult {
  const actual = resolveField(config, expr.field);
  const expected = expr.value;
  let passed = false;
  
  switch (expr.operator) {
    case "equals":
      passed = String(actual) === String(expected);
      break;
    case "not_equals":
      passed = String(actual) !== String(expected);
      break;
    case "contains":
      passed = typeof actual === "string" && typeof expected === "string"
        ? actual.includes(expected)
        : JSON.stringify(actual).includes(String(expected));
      break;
    case "not_contains":
      passed = typeof actual === "string" && typeof expected === "string"
        ? !actual.includes(expected)
        : !JSON.stringify(actual).includes(String(expected));
      break;
    case "greater_than":
      passed = Number(actual) > Number(expected);
      break;
    case "less_than":
      passed = Number(actual) < Number(expected);
      break;
    case "greater_than_or_equal":
      passed = Number(actual) >= Number(expected);
      break;
    case "less_than_or_equal":
      passed = Number(actual) <= Number(expected);
      break;
    case "exists":
      passed = actual !== undefined && actual !== null;
      break;
    case "not_exists":
      passed = actual === undefined || actual === null;
      break;
    case "matches_regex":
      try {
        passed = typeof actual === "string" && new RegExp(String(expected)).test(actual);
      } catch {
        passed = false;
      }
      break;
    case "in":
      passed = Array.isArray(expected) && expected.includes(actual);
      break;
    case "not_in":
      passed = Array.isArray(expected) && !expected.includes(actual);
      break;
    case "includes_any":
      passed = Array.isArray(actual) && Array.isArray(expected)
        && expected.some(v => actual.includes(v));
      break;
    case "includes_all":
      passed = Array.isArray(actual) && Array.isArray(expected)
        && expected.every(v => actual.includes(v));
      break;
    default:
      passed = false;
  }
  
  if (expr.negate) passed = !passed;
  
  return { passed, field: expr.field, actual, expected, operator: expr.operator };
}

/**
 * Evaluate a full dynamic rule against a config.
 */
export function evaluateDynamicRule(
  rule: DynamicRuleLogic,
  resourceType: string,
  config: Record<string, unknown>
): { passed: boolean; results: ExpressionResult[]; reasoning: string } {
  // Resource type filter
  if (rule.resource_type && rule.resource_type !== resourceType) {
    return {
      passed: true,
      results: [],
      reasoning: `Policy targets ${rule.resource_type}, not applicable to ${resourceType}.`,
    };
  }
  
  if (!rule.expressions || rule.expressions.length === 0) {
    return {
      passed: true,
      results: [],
      reasoning: "No expressions defined — policy passes by default.",
    };
  }
  
  const results = rule.expressions.map(expr => evaluateExpression(config, expr));
  const logic = rule.logic || "AND";
  
  const passed = logic === "AND"
    ? results.every(r => r.passed)
    : results.some(r => r.passed);
  
  const failedExprs = results.filter(r => !r.passed);
  const passedExprs = results.filter(r => r.passed);
  
  let reasoning: string;
  if (passed) {
    reasoning = `All ${results.length} expression(s) passed. ` +
      passedExprs.map(r => `${r.field} ${r.operator} ${JSON.stringify(r.expected)} → actual: ${JSON.stringify(r.actual)}`).join("; ");
  } else {
    reasoning = `${failedExprs.length}/${results.length} expression(s) failed. ` +
      failedExprs.map(r => `${r.field} ${r.operator} ${JSON.stringify(r.expected)} → actual: ${JSON.stringify(r.actual)}`).join("; ");
  }
  
  return { passed, results, reasoning };
}

/**
 * Convert legacy condition-based rules to expression format.
 * This provides backward compatibility with existing policies.
 */
export function legacyToExpressions(rule: DynamicRuleLogic): Expression[] {
  const { condition, value } = rule;
  if (!condition) return [];
  
  switch (condition) {
    case "must_not_be_public":
      return [
        { field: "$.public_access", operator: "not_equals", value: true },
        { field: "$.public", operator: "not_equals", value: true },
        { field: "$.publicly_accessible", operator: "not_equals", value: true },
      ];
    case "must_have_tag":
      return [{ field: `$.tags.${value}`, operator: "exists" }];
    case "must_be_encrypted":
      return [
        { field: "$.encrypted", operator: "equals", value: true },
      ];
    case "must_have_backup":
      return [{ field: "$.backup_retention", operator: "greater_than_or_equal", value: parseInt(value || "0") }];
    case "max_instance_size":
      // This one is complex — keep as a special expression
      return [{ field: "$.instance_type", operator: "exists" }];
    case "must_not_be_public_repo":
      return [{ field: "$.visibility", operator: "not_equals", value: "public" }];
    case "must_have_branch_protection":
      return [
        { field: "$.required_pull_request_reviews", operator: "equals", value: true },
      ];
    case "must_not_bypass_branch_protection":
      return [
        { field: "$.allow_force_pushes", operator: "not_equals", value: true },
        { field: "$.allow_deletions", operator: "not_equals", value: true },
      ];
    case "must_not_be_privileged":
      return [{ field: "$.privileged", operator: "not_equals", value: true }];
    case "must_not_use_host_network":
      return [
        { field: "$.host_network", operator: "not_equals", value: true },
        { field: "$.hostNetwork", operator: "not_equals", value: true },
      ];
    case "must_have_resource_limits":
      return [{ field: "$.resources.limits", operator: "exists" }];
    case "must_not_be_live_key":
      return [
        { field: "$.key_type", operator: "not_equals", value: "live" },
        { field: "$.livemode", operator: "not_equals", value: true },
      ];
    case "must_limit_refund_amount":
      return [{ field: "$.amount", operator: "less_than_or_equal", value: parseInt(value || "50000") }];
    case "must_be_in_region":
      return [{ field: "$.region", operator: "not_equals", value: value }];
    default:
      return [];
  }
}

/**
 * Check if a rule uses the new expression format.
 */
export function isExpressionRule(rule: unknown): rule is DynamicRuleLogic & { expressions: Expression[] } {
  return !!(rule && typeof rule === "object" && "expressions" in rule && Array.isArray((rule as any).expressions));
}

/**
 * The expression operators available in the UI.
 */
export const EXPRESSION_OPERATORS: { value: ExpressionOperator; label: string; needsValue: boolean }[] = [
  { value: "equals", label: "Equals", needsValue: true },
  { value: "not_equals", label: "Not Equals", needsValue: true },
  { value: "contains", label: "Contains", needsValue: true },
  { value: "not_contains", label: "Not Contains", needsValue: true },
  { value: "greater_than", label: "Greater Than", needsValue: true },
  { value: "less_than", label: "Less Than", needsValue: true },
  { value: "greater_than_or_equal", label: "≥", needsValue: true },
  { value: "less_than_or_equal", label: "≤", needsValue: true },
  { value: "exists", label: "Exists", needsValue: false },
  { value: "not_exists", label: "Not Exists", needsValue: false },
  { value: "matches_regex", label: "Matches Regex", needsValue: true },
  { value: "in", label: "In List", needsValue: true },
  { value: "not_in", label: "Not In List", needsValue: true },
  { value: "includes_any", label: "Includes Any", needsValue: true },
  { value: "includes_all", label: "Includes All", needsValue: true },
];
