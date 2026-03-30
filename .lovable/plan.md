

# Balanced Positioning: Permissions + Culture

## The Insight

Nzube solves two sides of the same problem:
1. **Permissions** — Agents shouldn't do things they're not allowed to do (guardrails, scoping, authorization)
2. **Culture** — When agents *are* allowed to act, they should act *the way we would* (alignment, tone, methodology)

The current product already has strong Permissions infrastructure (Policy Mesh, Agent Authorization, Environment Scoping, Budget Guardrails). The new Cultural OS vision adds the second dimension. The reframe should position these as **equal pillars**, not replace one with the other.

## Revised Messaging Framework

**Tagline concept**: *"Control what your agents can do. Shape how they do it."*

**Two Pillars** (replacing the old 5-module structure and the pure Cultural OS framing):

```text
┌─────────────────────────────────────────────────┐
│              NZUBE GOVERNANCE OS                │
├────────────────────┬────────────────────────────┤
│   PERMISSIONS      │   CULTURE                  │
│   (The Guardrails) │   (The Playbook)           │
├────────────────────┼────────────────────────────┤
│ Policy Mesh        │ Skill Certification        │
│ Agent Authorization│ SCL (Soft Constraints)     │
│ Environment Scoping│ Social Graph Context       │
│ Budget Guardrails  │ Brand Voice / Tone Rules   │
│ Approval Chains    │ KPI-Driven Behavior        │
│ Trust Scoring      │ Methodology Skills         │
├────────────────────┴────────────────────────────┤
│   SHARED FOUNDATION                             │
│   Sovereign Identity · Reasoning Ledger · Audit │
└─────────────────────────────────────────────────┘
```

## Implementation Changes (Delta from Previous Plan)

### 1. Data Model — No change
Same 4 tables (skills, skill_certifications, scl_rules, social_graph_context). The Permissions side already exists in the DB.

### 2. Sidebar Restructure — Updated grouping

```text
PERMISSIONS (The Guardrails)
  Dashboard
  Policy Registry
  Approval Chains
  Environments
  Simulate

CULTURE (The Playbook)
  Skill Registry        (NEW)
  SCL Compiler          (NEW)
  Social Graph          (NEW)

OPERATIONS
  Change Requests
  Agent Registry (with certified skills tab)
  Recipe Library

AUDIT & EVIDENCE
  Reasoning Ledger
  Audit Log
  Reports
  Shadow Digest

SETTINGS
  Templates, Integrations, Webhooks, API Docs, Settings
```

### 3. Landing Page — Dual-pillar hero
- Hero: *"Control what your agents can do. Shape how they do it."*
- Problem section: Two failure modes — unauthorized actions AND culturally misaligned actions
- Solution section: Side-by-side Permissions vs Culture pillars, showing they share a foundation (Identity, Ledger, Audit)
- Keep existing proof points (shadow mode stats, time-to-value)

### 4. Product Page — Restructured around dual pillars
- Section 1: Permissions Pillar (existing modules: Policy Mesh, Agent Gateway, Environment Scoping, Trust Scoring)
- Section 2: Culture Pillar (new modules: Skill Certification, SCL, Social Graph)
- Section 3: Shared Foundation (Sovereign Identity, Reasoning Ledger, Audit)

### 5. Use Cases Page — Add cultural scenarios alongside existing
- Keep existing infra governance use cases
- Add: "Enforcing brand voice across 50 agents", "No-Friday-deploys via natural language", "Seniority-aware routing"

### 6. Sandbox — Add culture demos alongside existing
- Existing tabs (Guided, Free-Form, Agent Trust, Environment Escalation, Cost Guardrails, Policy Conflicts, Approval Chain) stay — these demonstrate the Permissions pillar
- Add 3 new tabs for Culture pillar: Skill Certification, Cultural Translation, SCL Compiler

### 7. All other phases — Unchanged
Skill Registry page, SCL Compiler page, Social Graph page, Agent detail certification tab — all proceed as previously planned.

## Implementation Order

1. Database migration (4 new tables + enums + RLS)
2. Sidebar restructure (dual-pillar grouping)
3. Skill Registry page
4. SCL Compiler page
5. Social Graph page
6. Agent detail certification tab
7. Sandbox demos (3 new culture tabs)
8. Landing page rewrite (dual-pillar positioning)
9. Product page rewrite
10. Use Cases page update

## Technical Notes
- No changes to existing DB schema — Permissions tables (policies, agents, change_requests, environments) stay intact
- Skills link to policies via `linked_policy_ids` — bridging the two pillars
- SCL uses existing AI gateway (LOVABLE_API_KEY)
- All new pages follow existing patterns (Supabase queries, RLS, admin checks)

