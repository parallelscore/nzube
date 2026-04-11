import "dotenv/config";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// ── Config ──────────────────────────────────────────────────
const SUPABASE_URL = process.env.NZUBE_SUPABASE_URL;
const AGENT_API_KEY = process.env.NZUBE_AGENT_API_KEY;
const ENVIRONMENT_ID = process.env.NZUBE_ENVIRONMENT_ID ?? null;
const MANIFESTO_HASH = process.env.NZUBE_MANIFESTO_HASH ?? null;
const REVIEW_BASE_URL = process.env.NZUBE_REVIEW_URL ?? "https://intentos.lovable.app/change-requests";

if (!SUPABASE_URL || !AGENT_API_KEY) {
  console.error(
    "[NZUBE] Missing required env vars: NZUBE_SUPABASE_URL, NZUBE_AGENT_API_KEY"
  );
  process.exit(1);
}

if (!MANIFESTO_HASH) {
  console.error(
    "[NZUBE] WARNING: NZUBE_MANIFESTO_HASH is not set. Generate your .nzuberules.md from the Nzube dashboard and set this env var."
  );
  console.error(
    "[NZUBE] Requests will be rejected by the governance engine without a valid manifesto hash."
  );
}

// ── Types ───────────────────────────────────────────────────
interface SubmitChangeResponse {
  change_request_id: string;
  status: "auto_approved" | "pending_review" | "blocked";
  risk_level: "low" | "medium" | "high";
  policies_evaluated: number;
  policies_passed: number;
  policies_failed: number;
  reasoning_summary: string;
  violations: Array<{
    policy: string;
    result: string;
    remediation: string | null;
  }>;
  cost: {
    estimated_monthly_cents: number;
    cost_diff_cents: number;
    over_budget: boolean;
    budget_remaining_cents: number | null;
  };
  intent: {
    signed: boolean;
    hash: string | null;
  };
  policy_violation_details?: string;
  shadow_mode?: boolean;
  shadow_original_status?: string;
}

interface ErrorResponse {
  error: string;
  message?: string;
  details?: string[];
}

// ── Server ──────────────────────────────────────────────────
const server = new McpServer({
  name: "nzube-governance",
  version: "1.0.0",
});

server.tool(
  "propose_infrastructure_change",
  "Propose an infrastructure change through Nzube's zero-trust governance engine. " +
    "The change will be evaluated against active policies, budget constraints, and agent trust levels. " +
    "If blocked, you MUST read the violation details and adjust your configuration accordingly.",
  {
    resource_type: z
      .string()
      .describe(
        "Infrastructure or SaaS resource type. One of: ec2_instance, s3_bucket, rds_instance, security_group, iam_role, vpc, lambda_function, ecs_service, load_balancer, github_repository, github_branch_protection, github_action, k8s_deployment, k8s_pod, k8s_service, k8s_namespace, stripe_api_key, stripe_webhook, stripe_refund"
      ),
    current_config: z
      .string()
      .describe(
        "JSON string of the current resource configuration. Empty string or '{}' if this is a new resource."
      ),
    proposed_config: z
      .string()
      .describe(
        "JSON string of the intended resource configuration after the change."
      ),
    intent_reasoning: z
      .string()
      .describe(
        "Semantic explanation of WHY this change is being made. This is recorded in the cryptographic audit ledger and must be descriptive. " +
          "Example: 'Scaling read replicas from 2 to 4 to reduce DB latency during peak traffic as indicated by PagerDuty alert #902.'"
      ),
  },
  async ({ resource_type, current_config, proposed_config, intent_reasoning }) => {
    // ── Parse configs ──
    let parsedProposed: Record<string, unknown>;
    let parsedCurrent: Record<string, unknown> | null = null;

    try {
      parsedProposed = JSON.parse(proposed_config);
    } catch {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: "[NZUBE VALIDATION ERROR] proposed_config is not valid JSON. Please provide a valid JSON string representing the infrastructure configuration.",
          },
        ],
      };
    }

    try {
      const trimmed = current_config.trim();
      if (trimmed && trimmed !== "{}" && trimmed !== "") {
        parsedCurrent = JSON.parse(trimmed);
      }
    } catch {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: "[NZUBE VALIDATION ERROR] current_config is not valid JSON. Use an empty string or '{}' for new resources.",
          },
        ],
      };
    }

    // ── Validate manifesto hash ──
    if (!MANIFESTO_HASH) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: "[NZUBE AUTH ERROR] NZUBE_MANIFESTO_HASH is not configured. Generate your .nzuberules.md from the Nzube dashboard and set this environment variable before proposing changes.",
          },
        ],
      };
    }

    // ── Build payload for submit-change edge function ──
    const payload = {
      title: `[MCP] ${resource_type} change: ${intent_reasoning.slice(0, 80)}`,
      description: intent_reasoning,
      resource_type,
      proposed_config: parsedProposed,
      current_config: parsedCurrent,
      environment_id: ENVIRONMENT_ID,
      manifesto_hash: MANIFESTO_HASH,
      intent: {
        trigger_source: "MCP Client (Cursor/Claude Desktop/LangChain)",
        objective: intent_reasoning,
        action: `Modify ${resource_type}`,
        model_version: "mcp-stdio-v1",
      },
    };

    // ── Call Supabase edge function ──
    let response: Response;
    try {
      response = await fetch(
        `${SUPABASE_URL}/functions/v1/submit-change`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${AGENT_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
    } catch (err) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: `[NZUBE NETWORK ERROR] Failed to reach governance server: ${err instanceof Error ? err.message : "Unknown error"}. Check NZUBE_SUPABASE_URL.`,
          },
        ],
      };
    }

    const body = await response.json() as SubmitChangeResponse | ErrorResponse;

    // ── Handle HTTP errors ──
    if (!response.ok) {
      const errBody = body as ErrorResponse;
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: `[NZUBE ERROR ${response.status}] ${errBody.message || errBody.error || "Unknown error"}${errBody.details ? "\nDetails: " + errBody.details.join("; ") : ""}`,
          },
        ],
      };
    }

    const result = body as SubmitChangeResponse;

    // ── Route based on governance decision ──

    // BLOCKED — tell the LLM exactly what went wrong
    if (result.status === "blocked") {
      const violationDetails = result.policy_violation_details
        || result.violations
            .map(
              (v) =>
                `• Policy "${v.policy}" (${v.result}): ${v.remediation || "No remediation provided."}`
            )
            .join("\n")
        || result.reasoning_summary
        || "Unspecified policy violation.";

      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: [
              `[NZUBE BLOCKED] Your proposed ${resource_type} change was rejected by governance policies.`,
              ``,
              `Risk Level: ${result.risk_level}`,
              `Policies Evaluated: ${result.policies_evaluated} | Passed: ${result.policies_passed} | Failed: ${result.policies_failed}`,
              ``,
              `VIOLATION DETAILS — Read these carefully and adjust your proposed_config:`,
              violationDetails,
              ``,
              `Reasoning: ${result.reasoning_summary}`,
              ``,
              `Audit ID: ${result.change_request_id}`,
              result.cost.over_budget
                ? `⚠ BUDGET EXCEEDED: This change costs $${(result.cost.cost_diff_cents / 100).toFixed(2)}/mo but only $${((result.cost.budget_remaining_cents ?? 0) / 100).toFixed(2)} remains in your daily budget.`
                : "",
            ]
              .filter(Boolean)
              .join("\n"),
          },
        ],
      };
    }

    // FLAGGED FOR REVIEW — tell the LLM to move on
    if (result.status === "pending_review") {
      return {
        content: [
          {
            type: "text" as const,
            text: [
              `[NZUBE PENDING REVIEW] Your proposed ${resource_type} change has been flagged for human approval.`,
              ``,
              `Risk Level: ${result.risk_level}`,
              `Policies Evaluated: ${result.policies_evaluated} | Passed: ${result.policies_passed} | Failed: ${result.policies_failed}`,
              ``,
              `Reasoning: ${result.reasoning_summary}`,
              ``,
              `Review URL: ${REVIEW_BASE_URL}`,
              `Audit ID: ${result.change_request_id}`,
              ``,
              `The change is queued for human review. You should proceed to your next task.`,
              result.cost.over_budget
                ? `Note: This change was also flagged because it exceeds the agent's daily budget allocation.`
                : "",
            ]
              .filter(Boolean)
              .join("\n"),
          },
        ],
      };
    }

    // APPROVED — return success
    const shadowNote = result.shadow_mode && result.shadow_original_status
      ? `\n⚠ SHADOW MODE: This environment is in observation mode. In enforce mode, this change would have been ${result.shadow_original_status === "blocked" ? "BLOCKED" : "FLAGGED FOR REVIEW"}.`
      : "";

    return {
      content: [
        {
          type: "text" as const,
          text: [
            `[NZUBE APPROVED] Your proposed ${resource_type} change was auto-approved by governance policies.`,
            ``,
            `Risk Level: ${result.risk_level}`,
            `Policies Evaluated: ${result.policies_evaluated} | All Passed ✓`,
            ``,
            `Estimated Cost Impact: $${(result.cost.cost_diff_cents / 100).toFixed(2)}/month`,
            result.cost.budget_remaining_cents !== null
              ? `Daily Budget Remaining: $${(result.cost.budget_remaining_cents / 100).toFixed(2)}`
              : "",
            ``,
            `Audit ID: ${result.change_request_id}`,
            `Intent Signature: ${result.intent.signed ? "Verified ✓" : "Unsigned"}`,
            shadowNote,
          ]
            .filter(Boolean)
            .join("\n"),
        },
      ],
    };
  }
);

// ── Start ───────────────────────────────────────────────────
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[NZUBE MCP] Governance server running on stdio");
}

main().catch((err) => {
  console.error("[NZUBE MCP] Fatal:", err);
  process.exit(1);
});
