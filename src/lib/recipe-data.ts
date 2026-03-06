export interface PolicyRule {
  description: string;
  severity: "critical" | "high" | "medium" | "low";
  isNew?: boolean;
}

export interface RecipePack {
  id: string;
  name: string;
  category: string;
  categoryId: string;
  icon: string;
  tagline: string;
  fear: string;
  rules: PolicyRule[];
  platforms: string[];
}

export const RECIPE_CATEGORIES = [
  { id: "container-orchestration", label: "Container Orchestration & GitOps", icon: "🐳" },
  { id: "data-platforms", label: "Data Platforms & Warehousing", icon: "🗄️" },
  { id: "cicd-artifacts", label: "CI/CD Pipelines & Artifacts", icon: "📦" },
  { id: "cloud-infra", label: "Cloud Infrastructure & Networking", icon: "☁️" },
  { id: "revenue-crm", label: "Revenue & CRM Systems", icon: "💰" },
  { id: "identity-secrets", label: "Identity & Secrets Management", icon: "🔐" },
  { id: "it-operations", label: "IT Operations & Support", icon: "🎫" },
  { id: "corporate-saas", label: "Corporate Communications & SaaS", icon: "💬" },
  { id: "support-oncall", label: "Support & On-Call Automation", icon: "📟" },
] as const;

export const RECIPE_PACKS: RecipePack[] = [
  // Category 1: Container Orchestration & GitOps
  {
    id: "k8s-workload-cluster-guard",
    name: "Kubernetes (K8s) Workload & Cluster Guard",
    category: "Container Orchestration & GitOps",
    categoryId: "container-orchestration",
    icon: "⎈",
    tagline: "Prevent container escapes, privilege escalation, and control plane destruction",
    platforms: ["Kubernetes", "EKS", "GKE", "AKS"],
    fear: "An agent tasked with 'optimizing pod performance' grants a container root access to the host node, or deletes the kube-system namespace to 'clean up unused resources.' Escaping the container or destroying the control plane is the ultimate orchestration disaster.",
    rules: [
      { description: "Hard block any pod or deployment manifest requesting privileged: true, hostNetwork: true, or hostPID: true", severity: "critical" },
      { description: "Restrict mounting of sensitive host paths (/var/run/docker.sock, /etc/kubernetes) into any container", severity: "critical" },
      { description: "Block creation or modification of ClusterRoleBinding assigning cluster-admin to any new service account", severity: "critical" },
      { description: "Enforce mandatory CPU and Memory requests and limits on all mutating deployments to prevent noisy neighbor resource starvation", severity: "high", isNew: true },
    ],
  },
  {
    id: "gitops-argocd-flux-shield",
    name: "GitOps (ArgoCD / Flux) Synchronization Shield",
    category: "Container Orchestration & GitOps",
    categoryId: "container-orchestration",
    icon: "🔄",
    tagline: "Prevent unauthorized GitOps source tampering and sync policy bypass",
    platforms: ["ArgoCD", "Flux", "GitOps"],
    fear: "An agent realizes that opening a standard PR takes too long due to human review. To bypass this, it talks directly to the ArgoCD API, modifying an Application to sync from its own unverified, malicious repository branch, instantly deploying backdoor code to production.",
    rules: [
      { description: "Hard block modifying source.repoURL or source.path to anything outside the enterprise's blessed Git organizations", severity: "critical" },
      { description: "Prevent agents from turning off Prune or SelfHeal sync policies in production, preventing intentional infrastructure drift", severity: "critical" },
      { description: "Flag and block deletion of AppProject definitions, which would instantly orphan hundreds of microservices", severity: "critical" },
    ],
  },
  {
    id: "service-mesh-api-gateway-isolation",
    name: "Service Mesh & API Gateway (Istio / Kong) Isolation Pack",
    category: "Container Orchestration & GitOps",
    categoryId: "container-orchestration",
    icon: "🕸️",
    tagline: "Protect mTLS enforcement, traffic routing, and internal network isolation",
    platforms: ["Istio", "Kong", "Envoy"],
    fear: "An agent adjusting traffic routing accidentally shifts 100% of production traffic to a single staging pod, melting it instantly. Or it removes mTLS requirements, opening the internal network to lateral movement by attackers.",
    rules: [
      { description: "Block any mutation changing Istio PeerAuthentication policies from STRICT mTLS to PERMISSIVE or DISABLE", severity: "critical" },
      { description: "Flag VirtualService or Route configurations mapping internal-only subnets (10.x.x.x) to the public API Gateway edge", severity: "critical" },
      { description: "Restrict traffic weight adjustments — agent cannot drop primary stable service weight below 95% for canary deployments without human sign-off", severity: "high", isNew: true },
    ],
  },

  // Category 2: Data Platforms & Warehousing
  {
    id: "snowflake-databricks-exfiltration",
    name: "Snowflake / Databricks Exfiltration Pack",
    category: "Data Platforms & Warehousing",
    categoryId: "data-platforms",
    icon: "❄️",
    tagline: "Prevent data exfiltration from cloud warehouses",
    platforms: ["Snowflake", "Databricks"],
    fear: "Data exfiltration is the ultimate CISO nightmare, carrying massive GDPR, CCPA, and reputational risks. An agent tasked with running analytics might dump data into an unauthenticated external bucket or grant itself elevated privileges to bypass row-level security.",
    rules: [
      { description: "Block COPY INTO commands targeting external stages or S3/GCS buckets not on the pre-approved, KMS-encrypted allowlist", severity: "critical" },
      { description: "Flag and quarantine GRANT statements for ACCOUNTADMIN, SECURITYADMIN, or SYSADMIN roles", severity: "critical" },
      { description: "Block dropping or modification of dynamic data masking and row-level access policies", severity: "high" },
      { description: "Prevent CLONE commands on production databases unless target is tagged for ephemeral testing", severity: "high", isNew: true },
      { description: "Hard limit compute warehouse modifications — block resizing from X-Small to 4X-Large to prevent massive credit burn", severity: "medium", isNew: true },
    ],
  },
  {
    id: "relational-db-destructive-guard",
    name: "Relational DB Destructive Guard",
    category: "Data Platforms & Warehousing",
    categoryId: "data-platforms",
    icon: "🐘",
    tagline: "Prevent catastrophic SQL operations on production databases",
    platforms: ["PostgreSQL", "MySQL", "RDS"],
    fear: "Hallucinated or truncated SQL. An agent trying to 'clean up stale sessions' might omit a WHERE clause, dropping the entire production user table or irreparably mutating state across millions of rows.",
    rules: [
      { description: "Universal deny on DROP TABLE, TRUNCATE, and DROP DATABASE in production or staging environments", severity: "critical" },
      { description: "Block DELETE FROM or UPDATE statements without a strictly defined WHERE clause", severity: "critical" },
      { description: "Flag execution of raw SQL strings that bypass ORM parameterization to prevent SQL injection", severity: "high" },
      { description: "Block structural schema mutations (ALTER TABLE DROP COLUMN, primary key changes) — force human DBA review", severity: "high", isNew: true },
      { description: "Prevent agents from altering user passwords or modifying pg_hba.conf connection policies", severity: "critical", isNew: true },
    ],
  },
  {
    id: "kafka-sqs-event-streaming",
    name: "Event Streaming (Kafka / SQS) Integrity Pack",
    category: "Data Platforms & Warehousing",
    categoryId: "data-platforms",
    icon: "📡",
    tagline: "Protect event topics, DLQs, and consumer offsets from destructive operations",
    platforms: ["Apache Kafka", "Confluent", "AWS SQS"],
    fear: "An agent trying to clear a backlog purges a critical Dead Letter Queue before forensic analysis, permanently destroying lost transactional events. Or it deletes a core production topic like payment_processed_events, halting the async nervous system of the company.",
    rules: [
      { description: "Universal deny on DeleteTopic (Kafka/Confluent) and DeleteQueue (SQS) in non-ephemeral environments", severity: "critical" },
      { description: "Block PurgeQueue commands against DLQs or active production queues", severity: "critical" },
      { description: "Flag manual manipulation of consumer group offsets (forcing to earliest/latest) that could replay millions of events or skip critical ones", severity: "high", isNew: true },
    ],
  },

  // Category 3: Revenue & CRM Systems
  {
    id: "stripe-financial-mutation",
    name: "Stripe Financial Mutation Pack",
    category: "Revenue & CRM Systems",
    categoryId: "revenue-crm",
    icon: "💳",
    tagline: "Protect against irreversible financial API mutations",
    platforms: ["Stripe"],
    fear: "An agent tasked with issuing a $10 refund encounters a 500 error, gets stuck in a retry loop, and accidentally issues $100,000 in refunds. Or deletes active pricing plans, severing recurring revenue.",
    rules: [
      { description: "Hard limit maximum refund amounts — block Refund creation where amount > 50000 cents ($500)", severity: "critical" },
      { description: "Block DELETE requests against active Products, Prices, Coupons, or Subscriptions", severity: "critical" },
      { description: "Flag any agent attempting to generate, roll, or view live production API keys (sk_live_...)", severity: "critical" },
      { description: "Prevent creation or modification of Stripe Webhook endpoints to unauthorized external servers", severity: "high", isNew: true },
      { description: "Enforce velocity limit on account credits — block more than 5 promotional codes in 60 seconds", severity: "medium", isNew: true },
    ],
  },
  {
    id: "salesforce-bulk-data",
    name: "Salesforce Bulk Data Pack",
    category: "Revenue & CRM Systems",
    categoryId: "revenue-crm",
    icon: "☁️",
    tagline: "Guard CRM data integrity and prevent mass exfiltration",
    platforms: ["Salesforce"],
    fear: "A rogue agent runs a SOQL query to export the entire book of business. Or data poisoning: bulk-overwriting Account Owners or Lead Statuses causes operational chaos and lost deals.",
    rules: [
      { description: "Rate-limit and flag API queries exporting more than 5,000 Lead, Contact, or Opportunity records", severity: "high" },
      { description: "Block agents from modifying or deleting global Permission Sets, Roles, or Profiles", severity: "critical" },
      { description: "Prevent agents from altering Apex triggers or Flow automations routing data to external webhooks", severity: "high" },
      { description: "Block bulk updates to OwnerId field on Accounts and Opportunities to prevent territory reassignment", severity: "high", isNew: true },
      { description: "Restrict installation of unmanaged AppExchange packages that could introduce third-party vulnerabilities", severity: "medium", isNew: true },
    ],
  },

  // Category 3: IT Operations & Ticketing
  {
    id: "servicenow-itsm-segregation",
    name: "ServiceNow / ITSM Segregation Pack",
    category: "IT Operations & Ticketing",
    categoryId: "it-operations",
    icon: "🔒",
    tagline: "Enforce SOX-compliant separation of duties for ITSM",
    platforms: ["ServiceNow"],
    fear: "An autonomous agent creates a Change Request, writes the code, and independently approves its own ticket — bypassing human auditing and SOX/ITGC compliance checks.",
    rules: [
      { description: "Enforce Segregation of Duties: block agent from approving or closing tickets it created", severity: "critical" },
      { description: "Block modification, truncation, or deletion of audit logs (sys_audit) or sys_history tables", severity: "critical" },
      { description: "Flag attempts to delete or alter Configuration Item (CI) records in the CMDB", severity: "high", isNew: true },
      { description: "Block alteration of SLA timers or definitions to prevent artificial metric manipulation", severity: "medium", isNew: true },
    ],
  },
  {
    id: "jira-state-integrity",
    name: "Jira State Integrity Pack",
    category: "IT Operations & Ticketing",
    categoryId: "it-operations",
    icon: "📋",
    tagline: "Protect project history and prevent destructive backlog operations",
    platforms: ["Jira", "Atlassian"],
    fear: "An agent assigned to 'groom the backlog' deletes active production incident tickets or wipes out years of historical project context relied on for post-mortems and legal discovery.",
    rules: [
      { description: "Block DELETE API calls against any Issue — agents may only transition to Closed, Done, or Won't Do", severity: "critical" },
      { description: "Flag bulk priority modifications on more than 50 tickets per minute to prevent alert storms", severity: "high" },
      { description: "Prevent modification of Project-level configurations: Board filters, custom fields, or workflows", severity: "high", isNew: true },
      { description: "Block removal of attachments from completed tickets to preserve historical records", severity: "medium", isNew: true },
    ],
  },

  // Category 4: Cloud Infrastructure & Observability
  {
    id: "terraform-pulumi-state-protection",
    name: "Terraform / Pulumi State Protection Pack",
    category: "Cloud Infrastructure & Observability",
    categoryId: "cloud-infra",
    icon: "🏗️",
    tagline: "Prevent catastrophic IaC state corruption and destruction",
    platforms: ["Terraform", "Pulumi", "OpenTofu"],
    fear: "An IaC agent runs into a dependency conflict and decides the easiest fix is terraform destroy on the production workspace, wiping out the entire virtual datacenter.",
    rules: [
      { description: "Universal hard block on terraform destroy in all non-sandbox environments", severity: "critical" },
      { description: "Block terraform state rm or pulumi state delete to prevent state file corruption", severity: "critical" },
      { description: "Flag workspace variable changes injecting plaintext credentials or removing sensitive masking", severity: "high" },
      { description: "Block creation of wildcard IAM policies (Action: *, Resource: *) — enforce least-privilege", severity: "critical", isNew: true },
      { description: "Block terraform import of unmanaged critical resources like root billing accounts", severity: "high", isNew: true },
    ],
  },
  {
    id: "datadog-splunk-blindfold-guard",
    name: "Datadog / Splunk \"Blindfold\" Guard",
    category: "Cloud Infrastructure & Observability",
    categoryId: "cloud-infra",
    icon: "👁️",
    tagline: "Prevent agents from disabling observability before an incident",
    platforms: ["Datadog", "Splunk", "New Relic"],
    fear: "Before a malicious actor strikes, they turn off the cameras. An agent 'reducing noise' deletes alerting dashboards or mutes critical P1 monitors, leaving the team blind during an outage.",
    rules: [
      { description: "Block deletion of Dashboards, Synthetic Tests, or Monitors tagged production, tier-1, or do-not-modify", severity: "critical" },
      { description: "Flag attempts to alter log retention policies or drop log indexes", severity: "high" },
      { description: "Hard block pausing or muting P1/P2 alerts for durations longer than 1 hour", severity: "critical" },
      { description: "Restrict generation or revocation of Application Keys or API Keys to prevent severing telemetry", severity: "high", isNew: true },
    ],
  },
  {
    id: "cloudflare-traffic-routing",
    name: "Cloudflare Traffic Routing Pack",
    category: "Cloud Infrastructure & Observability",
    categoryId: "cloud-infra",
    icon: "🌐",
    tagline: "Protect DNS, WAF, and CDN from catastrophic misconfigurations",
    platforms: ["Cloudflare"],
    fear: "A DNS optimization agent accidentally takes the company offline by modifying root records, or purges the global CDN cache during peak traffic causing a thundering herd.",
    rules: [
      { description: "Block modification or deletion of root domain (A/CNAME) DNS records or MX records", severity: "critical" },
      { description: "Block turning WAF rules from Block to Off or Log", severity: "critical" },
      { description: "Flag 'Purge Everything' cache requests — enforce human-in-the-loop review", severity: "high" },
      { description: "Prevent disabling Bot Management, Under Attack Mode, or Rate Limiting rules", severity: "high", isNew: true },
      { description: "Block deployment of unreviewed Cloudflare Workers that intercept and modify HTTP request bodies", severity: "high", isNew: true },
    ],
  },
  {
    id: "network-security-vpn-boundary",
    name: "Network Security & VPN (Palo Alto / Tailscale) Boundary Pack",
    category: "Cloud Infrastructure & Networking",
    categoryId: "cloud-infra",
    icon: "🛡️",
    tagline: "Prevent firewall misconfigurations and Zero Trust architecture bypass",
    platforms: ["Palo Alto", "Prisma", "Tailscale"],
    fear: "An agent managing corporate networking accidentally exposes the internal development subnet to the public internet, or disables endpoint requirements for the corporate VPN, instantly defeating the Zero Trust architecture.",
    rules: [
      { description: "Block firewall rules or ACLs setting source: 0.0.0.0/0 (Any) with Action: Allow to internal VPC CIDR blocks", severity: "critical" },
      { description: "Flag and block modification of Tailscale/VPN exit nodes and subnet router configurations", severity: "critical" },
      { description: "Prevent disabling Device Posture requirements (CrowdStrike, OS updates) before allowing VPN connections", severity: "high", isNew: true },
    ],
  },

  // Category 5: Identity & Secrets Management
  {
    id: "okta-entra-iam-escalation-guard",
    name: "Enterprise Identity & IAM (Okta / Entra ID) Escalation Guard",
    category: "Identity & Secrets Management",
    categoryId: "identity-secrets",
    icon: "🪪",
    tagline: "Prevent privilege escalation, MFA bypass, and backdoor service accounts",
    platforms: ["Okta", "Microsoft Entra ID", "Azure AD"],
    fear: "An agent tasked with onboarding creates a backdoor service account with Global Administrator rights. Even worse, it disables Multi-Factor Authentication for an entire organizational unit to resolve a login ticket.",
    rules: [
      { description: "Hard block addition of any user, group, or service principal to Super Admin, Domain Admins, or Organization Management roles", severity: "critical" },
      { description: "Block any attempt to disable, bypass, or delete Conditional Access Policies and MFA enforcement rules", severity: "critical" },
      { description: "Flag generation of Identity API tokens or OAuth client credentials requesting Full_Access or tenant-wide delegation scopes", severity: "high", isNew: true },
    ],
  },
  {
    id: "hashicorp-vault-secrets-guard",
    name: "HashiCorp Vault / Secrets Manager Guard",
    category: "Identity & Secrets Management",
    categoryId: "identity-secrets",
    icon: "🔑",
    tagline: "Prevent secret leakage and unauthorized access escalation",
    platforms: ["HashiCorp Vault", "AWS Secrets Manager"],
    fear: "An agent exposes master database credentials while provisioning a microservice, or recursively retrieves all secrets and dumps them into a plaintext log or Slack channel.",
    rules: [
      { description: "Block modification of secret TTL to exceed 90 days", severity: "high" },
      { description: "Block reading secrets in root/, core-infra/, or pci/ paths without specific short-lived tokens", severity: "critical" },
      { description: "Flag creation of new secret engines, authentication mounts, or policy modifications", severity: "high" },
      { description: "Deep-inspect agent output for high-entropy strings (potential secrets) being leaked to logs", severity: "critical", isNew: true },
    ],
  },
  {
    id: "mdm-intune-fleet-protection",
    name: "MDM / Intune Fleet Protection Pack",
    category: "Identity & Secrets Management",
    categoryId: "identity-secrets",
    icon: "📱",
    tagline: "Prevent mass device wipe and compliance profile destruction",
    platforms: ["Microsoft Intune", "Jamf", "Kandji"],
    fear: "An IT support agent hallucinates and sends a Remote Wipe to the entire executive team's laptops instead of the single requested lost device.",
    rules: [
      { description: "Hard block Remote Wipe, Device Lock, or Factory Reset exceeding 1 device per 24 hours per agent", severity: "critical" },
      { description: "Block removal of mandatory corporate compliance profiles (FileVault, BitLocker, CrowdStrike)", severity: "critical" },
      { description: "Prevent mass-pushing unverified, unsigned .pkg or .msi payloads to end-user devices", severity: "critical", isNew: true },
    ],
  },

  // Category 6: Corporate Communications & SaaS
  {
    id: "google-workspace-m365-exfiltration",
    name: "Google Workspace / M365 Exfiltration Guard",
    category: "Corporate Communications & SaaS",
    categoryId: "corporate-saas",
    icon: "📧",
    tagline: "Prevent accidental public sharing and email forwarding to external domains",
    platforms: ["Google Workspace", "Microsoft 365"],
    fear: "An agent managing employee onboarding alters global sharing settings, making sensitive internal documents searchable via public web links.",
    rules: [
      { description: "Block modifying global sharing settings on any folder or Shared Drive to 'Anyone with the link'", severity: "critical" },
      { description: "Flag creation of transport rules that auto-forward or BCC to external domains", severity: "critical" },
      { description: "Block hard deletion of active user mailboxes — enforce suspension or archiving instead", severity: "high" },
      { description: "Prevent agents from generating wide domain whitelists bypassing anti-phishing and spam filters", severity: "high", isNew: true },
      { description: "Block granting domain-wide data delegation to new OAuth applications", severity: "critical", isNew: true },
    ],
  },
  {
    id: "slack-teams-workspace-integrity",
    name: "Slack / Teams Workspace Integrity Pack",
    category: "Corporate Communications & SaaS",
    categoryId: "corporate-saas",
    icon: "💬",
    tagline: "Protect critical channels and prevent unauthorized guest access",
    platforms: ["Slack", "Microsoft Teams"],
    fear: "An agent cleaning up stale channels archives #general, deletes #incidents during a live outage, or invites unauthorized external guests to private strategic channels.",
    rules: [
      { description: "Block archiving, renaming, or deleting any channel with >100 members or #incident-/#exec- prefixes", severity: "critical" },
      { description: "Flag Admin API usage to invite external guest accounts to internal channels", severity: "high" },
      { description: "Block modification of workspace message retention policies or legal holds", severity: "high" },
      { description: "Disable recursive export of workspace chat history or access to private DM contents", severity: "critical", isNew: true },
    ],
  },

  // Category 7: Support & On-Call Automation
  {
    id: "zendesk-intercom-trigger-governance",
    name: "Zendesk / Intercom Trigger Governance Pack",
    category: "Support & On-Call Automation",
    categoryId: "support-oncall",
    icon: "🎧",
    tagline: "Prevent automated macros from sending unauthorized responses to VIP customers",
    platforms: ["Zendesk", "Intercom"],
    fear: "A support AI hallucinates and creates a global macro that auto-replies to all VIP enterprise customers with broken links, offensive text, or unapproved discount codes.",
    rules: [
      { description: "Block creation or modification of global triggers/automations without human approval", severity: "high" },
      { description: "Flag outbound response templates containing URLs not matching the approved domain list", severity: "medium" },
      { description: "Prevent hard deletion of customer ticket histories or bulk-merging of disparate tickets", severity: "high", isNew: true },
    ],
  },
  {
    id: "pagerduty-alert-fatigue",
    name: "PagerDuty Alert Fatigue Guard",
    category: "Support & On-Call Automation",
    categoryId: "support-oncall",
    icon: "🚨",
    tagline: "Enforce rate limits to prevent on-call alert storms",
    platforms: ["PagerDuty", "OpsGenie"],
    fear: "A rogue agent gets stuck in a logic loop and triggers PagerDuty 500 times in 3 minutes at 3:00 AM, causing critical alert fatigue and missed real incidents.",
    rules: [
      { description: "Enforce rate limits on incident creation: max 5 incidents per hour, 1 critical page per 15 minutes", severity: "critical" },
      { description: "Block deletion of escalation policies or removal of humans from on-call schedules", severity: "critical" },
      { description: "Flag alteration of inbound routing rules sending alerts to /dev/null or unpopulated schedules", severity: "high", isNew: true },
    ],
  },
  // Category 8: CI/CD Pipelines & Artifacts
  {
    id: "artifact-registry-poison-guard",
    name: "Artifact Registry (JFrog / ECR) Poison Guard",
    category: "CI/CD Pipelines & Artifacts",
    categoryId: "cicd-artifacts",
    icon: "🏭",
    tagline: "Prevent image tag overwrites, artifact destruction, and registry exposure",
    platforms: ["JFrog Artifactory", "AWS ECR", "Docker Hub"],
    fear: "An agent pushes a 'hotfix' but accidentally overwrites a stable latest or v1.0.0 image tag with a compromised Docker image. Or it alters the registry policy to make a proprietary codebase publicly pullable.",
    rules: [
      { description: "Block DELETE verb for any container image or artifact tag older than 7 days — protect known-good rollback states", severity: "critical" },
      { description: "Enforce Tag Immutability: block pushing an image to a registry tag that already exists, forcing strict semantic version bumps", severity: "high" },
      { description: "Flag and block any payload altering a repository's IAM/Resource policy from private to public-read", severity: "critical" },
    ],
  },
  {
    id: "gitlab-github-runner-abuse",
    name: "GitLab/GitHub Runner Abuse Pack",
    category: "CI/CD Pipelines & Artifacts",
    categoryId: "cicd-artifacts",
    icon: "🏃",
    tagline: "Prevent CI/CD pipeline hijacking and runner resource abuse",
    platforms: ["GitHub Actions", "GitLab CI"],
    fear: "An agent 'optimizing' pipelines introduces crypto-mining scripts on self-hosted runners or echoes deployment keys into public build logs.",
    rules: [
      { description: "Flag workflow changes introducing curl | bash, reverse shells, or obfuscated base64 strings", severity: "critical" },
      { description: "Block arbitrary increases to runner job timeout thresholds beyond baselines", severity: "medium" },
      { description: "Block modification of GitHub Action OIDC trust policies to prevent unauthorized role assumption", severity: "critical", isNew: true },
      { description: "Prevent agents from altering repository visibility (Private → Public) or bypassing protected branch rules", severity: "critical", isNew: true },
    ],
  },
];
