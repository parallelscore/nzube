# Nzube — AI Governance Platform

Zero-trust infrastructure governance for autonomous AI agents. Nzube acts as the invisible connective tissue between any LLM framework and your cloud infrastructure, enforcing policies, budgets, and audit trails in real time.

## Architecture

- **Web Dashboard** — React/Vite/Tailwind app for policy management, agent oversight, approval workflows, and compliance reporting.
- **Backend** — Lovable Cloud (Supabase) for data persistence, auth, edge functions, and real-time subscriptions.
- **MCP Server** — Standalone Model Context Protocol server that plugs into Cursor, Claude Desktop, LangChain, or any MCP-compatible client.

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

### Cursor Integration

Add to your `.cursor/mcp.json`:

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

### Claude Desktop Integration

Add to your `claude_desktop_config.json`:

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
