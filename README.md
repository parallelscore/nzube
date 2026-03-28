# Nzube — AI Governance Platform

Zero-trust infrastructure governance for autonomous AI agents. Nzube acts as the invisible connective tissue between any LLM framework and your cloud infrastructure, enforcing policies, budgets, and audit trails in real time.

## How It Works

Nzube follows a strict lifecycle for every AI agent interaction — no exceptions.

### 1. Provisioning (The HR Onboarding)

A human engineer provisions an agent identity in the Nzube dashboard — e.g. `aws-billing-optimizer`. Nzube issues a scoped `NZUBE_AGENT_API_KEY` tied to that identity, its authorized resource types, environments, trust level, and daily budget.

The agent doesn't register itself. It is **given** an identity it cannot modify.

### 2. Binding (The Badge Scan)

The engineer injects those credentials into the environment where the LLM runs (Cursor, Claude Desktop, LangChain, etc.) via the MCP server configuration. When the agent starts, it wakes up already wearing a corporate ID badge it cannot take off.

```json
{
  "mcpServers": {
    "nzube": {
      "command": "node",
      "args": ["/path/to/mcp/dist/index.js"],
      "env": {
        "NZUBE_SUPABASE_URL": "https://your-project.supabase.co",
        "NZUBE_AGENT_API_KEY": "nzube_ak_..."
      }
    }
  }
}
```

### 3. Intention (The Ask)

The agent analyzes its workload and decides on an infrastructure change — say, terminating three idle EC2 instances. Because it is bound by the MCP, it **does not have** the actual cloud credentials. It must use the `propose_infrastructure_change` tool, submitting the configuration diff and its semantic reasoning for the cryptographic audit ledger.

```
resource_type: "ec2_instance"
proposed_config: { "action": "terminate", "instance_ids": ["i-0a1b2c", "i-3d4e5f", "i-6g7h8i"] }
intent_reasoning: "Terminating 3 idle EC2 instances identified by CloudWatch metrics showing <2% CPU for 14 days. Estimated savings: $127/month."
```

### 4. The Gate (Sign-Off)

The request hits Nzube's governance engine. Three outcomes:

| Outcome | When | What Happens |
|---------|------|-------------|
| **Auto-approved** | Change matches agent permissions, passes all policies, within budget | Approved instantly. No human needed. You have an autonomous agent, not a high-maintenance intern. |
| **Flagged for review** | Agent touches a production resource, exceeds trust level, or trips a medium-risk policy | MCP tells the agent: *"Wait. The humans are looking at this."* The agent moves on to its next task. |
| **Blocked** | Agent hallucinates — e.g. tries to open Port 22 to `0.0.0.0/0` | MCP feeds the **exact policy violation** back into the LLM context window so it can correct its own configuration. |

Every decision — approved, flagged, or blocked — is recorded in the immutable reasoning ledger with a cryptographically signed intent payload.

---

## Architecture

- **Web Dashboard** — React/Vite/Tailwind app for policy management, agent oversight, approval workflows, and compliance reporting.
- **Backend** — Lovable Cloud (Supabase) for data persistence, auth, edge functions, and real-time subscriptions.
- **MCP Server** — Standalone Model Context Protocol server that plugs into Cursor, Claude Desktop, LangChain, or any MCP-compatible client.

### Pillar I: Governance of the Decentralized Workforce

- **Policy Mesh** — Hierarchical environment inheritance with conflict resolution (Safety: Global > Local, Compliance: tighten only, Culture: Local > Global). Environments support `parent_environment_id` for tree-based propagation.
- **Sovereign Identity** — W3C-compliant DID documents (`did:nzube:agent:<uuid>`) with ECDSA P-256 keys, compliance certs, and policy lineage. Cross-environment agent loans via Verifiable Credentials that expose trust metadata without private config.
- **Proof of Intent** — Tamper-evident block chain on the reasoning ledger. Each entry includes a SHA-256 `context_window_hash`, a `previous_block_hash` link, and a `redaction_manifest` for HIPAA/SOC2 PII compliance.

## MCP Server (Bring Your Own Agent)

The `mcp/` directory contains a standalone MCP server that acts as a zero-trust middleware between any LLM and Nzube's governance engine.

### Setup

```sh
cd mcp
npm install
npm run build
```

### Configuration

Create `mcp/.env` (see `mcp/.env.example`):

```env
NZUBE_SUPABASE_URL=https://your-project.supabase.co
NZUBE_AGENT_API_KEY=your-agent-api-key
NZUBE_ENVIRONMENT_ID=optional-environment-uuid
NZUBE_REVIEW_URL=https://intentos.lovable.app/change-requests
```

### Client Integration

**Cursor** — add to `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "nzube": {
      "command": "node",
      "args": ["/absolute/path/to/mcp/dist/index.js"],
      "env": {
        "NZUBE_SUPABASE_URL": "https://your-project.supabase.co",
        "NZUBE_AGENT_API_KEY": "your-agent-api-key",
        "NZUBE_ENVIRONMENT_ID": ""
      }
    }
  }
}
```

**Claude Desktop** — add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "nzube": {
      "command": "node",
      "args": ["/absolute/path/to/mcp/dist/index.js"],
      "env": {
        "NZUBE_SUPABASE_URL": "https://your-project.supabase.co",
        "NZUBE_AGENT_API_KEY": "your-agent-api-key"
      }
    }
  }
}
```

### Available Tools

| Tool | Description |
|------|-------------|
| `propose_infrastructure_change` | Submit an infrastructure change through Nzube's governance engine. Evaluates against active policies, budget constraints, and agent trust levels. |

### Guardrail Bounce Behavior

The MCP server translates governance decisions into LLM-readable responses:

- **Blocked** → Returns `isError: true` with detailed policy violation explanations and remediation steps. The LLM is instructed to adjust its configuration.
- **Pending Review** → Returns success with a review URL. The LLM is told to proceed to its next task.
- **Approved** → Returns success with the audit ID and cost impact.

## Web Dashboard

### Local Development

```sh
npm install
npm run dev
```

### Tech Stack

- Vite + React + TypeScript
- Tailwind CSS + shadcn/ui
- Lovable Cloud (Supabase) for backend
- Recharts for data visualization

## Deployment

The web dashboard is deployed via [Lovable](https://lovable.dev). The MCP server is distributed as a local Node.js process that runs alongside any MCP-compatible client.
