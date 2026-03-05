import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = [
  'https://intentos.lovable.app',
  'https://id-preview--19dca20f-66af-4d3b-8f96-f9a2df8c75e5.lovable.app',
  'http://localhost:5173',
  'http://localhost:8080',
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  };
}

const policyTemplates = [
  { name: "No Public S3 Buckets", description: "S3 buckets must not have public access enabled.", tier: "safety", severity: "critical", status: "active", tags: ["SOC2", "AWS", "S3"], rule_logic: { resource_type: "s3_bucket", condition: "must_not_be_public", operator: "equals", value: "true" } },
  { name: "All Resources Must Be Tagged (cost center)", description: "Every resource must include a cost_center tag.", tier: "compliance", severity: "high", status: "active", tags: ["FinOps", "AWS"], rule_logic: { resource_type: "ec2_instance", condition: "must_have_tag", operator: "equals", value: "cost_center" } },
  { name: "All Resources Must Be Tagged (environment)", description: "Every resource must include an environment tag.", tier: "compliance", severity: "high", status: "active", tags: ["FinOps", "AWS"], rule_logic: { resource_type: "ec2_instance", condition: "must_have_tag", operator: "equals", value: "environment" } },
  { name: "Encryption at Rest Required (RDS)", description: "All RDS instances must have encryption at rest enabled.", tier: "safety", severity: "critical", status: "active", tags: ["SOC2", "AWS", "RDS"], rule_logic: { resource_type: "rds_instance", condition: "must_be_encrypted", operator: "equals", value: "true" } },
  { name: "Encryption at Rest Required (S3)", description: "All S3 buckets must have server-side encryption enabled.", tier: "safety", severity: "critical", status: "active", tags: ["SOC2", "AWS", "S3"], rule_logic: { resource_type: "s3_bucket", condition: "must_be_encrypted", operator: "equals", value: "true" } },
  { name: "Encryption in Transit Required", description: "All data must be encrypted in transit using TLS.", tier: "safety", severity: "high", status: "active", tags: ["SOC2", "Security"], rule_logic: { resource_type: "security_group", condition: "must_be_encrypted", operator: "equals", value: "transit" } },
  { name: "No Provisioning in Restricted Regions", description: "Resources must not be provisioned in restricted regions.", tier: "compliance", severity: "high", status: "active", tags: ["Compliance", "AWS"], rule_logic: { resource_type: "ec2_instance", condition: "must_be_in_region", operator: "not_equals", value: "cn-north-1" } },
  { name: "Max Instance Size Limit", description: "EC2 instances must not exceed the maximum allowed size.", tier: "compliance", severity: "medium", status: "active", tags: ["FinOps", "AWS", "EC2"], rule_logic: { resource_type: "ec2_instance", condition: "max_instance_size", operator: "less_than", value: "4xlarge" } },
  { name: "Security Groups Must Not Allow 0.0.0.0/0 Ingress", description: "No unrestricted inbound access.", tier: "safety", severity: "critical", status: "active", tags: ["Security", "AWS"], rule_logic: { resource_type: "security_group", condition: "must_not_be_public", operator: "not_equals", value: "0.0.0.0/0" } },
  { name: "RDS Must Have Multi-AZ Enabled", description: "Production RDS must have Multi-AZ.", tier: "compliance", severity: "high", status: "active", tags: ["Reliability", "AWS", "RDS"], rule_logic: { resource_type: "rds_instance", condition: "must_have_tag", operator: "equals", value: "multi_az" } },
  { name: "All IAM Roles Must Have MFA", description: "IAM roles with console access must enforce MFA.", tier: "safety", severity: "critical", status: "active", tags: ["Security", "AWS", "IAM"], rule_logic: { resource_type: "iam_role", condition: "must_have_tag", operator: "equals", value: "mfa_enabled" } },
  { name: "VPC Must Have Flow Logs Enabled", description: "All VPCs must have flow logs enabled.", tier: "compliance", severity: "medium", status: "active", tags: ["Monitoring", "AWS", "VPC"], rule_logic: { resource_type: "vpc", condition: "must_have_tag", operator: "equals", value: "flow_logs" } },
  { name: "Lambda Functions Must Have Timeout Limits", description: "Lambda functions max timeout 300 seconds.", tier: "compliance", severity: "medium", status: "active", tags: ["AWS", "Lambda"], rule_logic: { resource_type: "lambda_function", condition: "max_instance_size", operator: "less_than", value: "300" } },
  { name: "Backup Retention Minimum (7 days)", description: "Database backups retained for at least 7 days.", tier: "compliance", severity: "high", status: "active", tags: ["Reliability", "AWS", "RDS"], rule_logic: { resource_type: "rds_instance", condition: "must_have_backup", operator: "greater_than", value: "7" } },
  { name: "No Hardcoded Credentials in Config", description: "Configurations must not contain hardcoded credentials.", tier: "safety", severity: "critical", status: "active", tags: ["Security", "DevOps"], rule_logic: { resource_type: "ec2_instance", condition: "must_not_be_public", operator: "not_equals", value: "credentials" } },
];

const sampleCRs = [
  { title: "Provision staging RDS instance", description: "Deploy a new PostgreSQL RDS instance for staging.", source: "agent", agent_name: "infra-agent-prod", resource_type: "rds_instance", proposed_config: { engine: "postgres", version: "15.4", instance_class: "db.r6g.large", multi_az: true, encrypted: true, backup_retention: 14, region: "us-east-1", tags: { environment: "staging", cost_center: "engineering" } }, risk_level: "low", status: "auto_approved" },
  { title: "Create public S3 bucket for marketing", description: "Create an S3 bucket with public read access.", source: "manual", agent_name: null, resource_type: "s3_bucket", proposed_config: { bucket_name: "acme-marketing-assets", public_access: true, encryption: false, region: "us-east-1" }, risk_level: "high", status: "blocked" },
  { title: "Scale up production EC2 fleet", description: "Increase EC2 fleet from 3 to 8 instances.", source: "agent", agent_name: "cost-optimizer-v2", resource_type: "ec2_instance", proposed_config: { instance_type: "c5.2xlarge", count: 8, region: "us-west-2", tags: { environment: "production", cost_center: "platform" } }, risk_level: "medium", status: "approved" },
  { title: "Open security group for debugging", description: "Temporarily open port 22 to 0.0.0.0/0.", source: "manual", agent_name: null, resource_type: "security_group", proposed_config: { ingress: [{ port: 22, protocol: "tcp", cidr: "0.0.0.0/0" }], vpc_id: "vpc-0abc123" }, risk_level: "high", status: "rejected" },
  { title: "Deploy Lambda for image processing", description: "New Lambda for thumbnail generation.", source: "agent", agent_name: "security-scanner", resource_type: "lambda_function", proposed_config: { function_name: "image-processor", runtime: "python3.11", memory: 512, timeout: 60, region: "us-east-1", tags: { environment: "production", cost_center: "media" } }, risk_level: "low", status: "auto_approved" },
  { title: "Create IAM role for CI/CD pipeline", description: "New IAM role for GitHub Actions.", source: "agent", agent_name: "infra-agent-prod", resource_type: "iam_role", proposed_config: { role_name: "github-actions-deploy", mfa_enabled: true, policies: ["AmazonECS_FullAccess"], tags: { environment: "ci", cost_center: "devops" } }, risk_level: "medium", status: "pending_review" },
  { title: "Provision VPC with flow logs", description: "New VPC for data analytics.", source: "agent", agent_name: "infra-agent-prod", resource_type: "vpc", proposed_config: { cidr: "10.2.0.0/16", flow_logs: true, subnets: { private: 3, public: 1 }, region: "us-east-1", tags: { environment: "production", cost_center: "data" } }, risk_level: "low", status: "approved" },
  { title: "Deploy unencrypted RDS in restricted region", description: "RDS in cn-north-1 without encryption.", source: "manual", agent_name: null, resource_type: "rds_instance", proposed_config: { engine: "mysql", version: "8.0", instance_class: "db.t3.medium", multi_az: false, encrypted: false, region: "cn-north-1" }, risk_level: "high", status: "blocked" },
  { title: "Update Lambda timeout to 600s", description: "Increase batch-processor timeout.", source: "agent", agent_name: "cost-optimizer-v2", resource_type: "lambda_function", proposed_config: { function_name: "batch-processor", timeout: 600, memory: 1024 }, risk_level: "medium", status: "pending_review" },
];

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Authenticate caller via JWT
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const token = authHeader.replace("Bearer ", "");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  let authenticated = false;
  if (token === serviceRoleKey) {
    authenticated = true;
  } else {
    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data, error } = await anonClient.auth.getClaims(token);
    if (!error && data?.claims) {
      authenticated = true;
    }
  }

  if (!authenticated) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { count } = await supabase.from('policies').select('*', { count: 'exact', head: true });
    if (count && count > 0) {
      return new Response(JSON.stringify({ message: 'Already seeded', policies: count }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: policies, error: pErr } = await supabase.from('policies').insert(policyTemplates).select();
    if (pErr) throw pErr;

    const { data: crs, error: crErr } = await supabase.from('change_requests').insert(sampleCRs).select();
    if (crErr) throw crErr;

    const evaluations: any[] = [];
    const ledgerEntries: any[] = [];

    for (const cr of crs || []) {
      let passed = 0;
      let failed = 0;
      const config = cr.proposed_config as Record<string, any>;

      for (const policy of policies || []) {
        const rule = policy.rule_logic as any;
        if (!rule || rule.resource_type !== cr.resource_type) {
          passed++;
          evaluations.push({
            change_request_id: cr.id,
            policy_id: policy.id,
            result: 'pass',
            reasoning: `Policy targets ${rule?.resource_type || 'unknown'}, not applicable to ${cr.resource_type}.`,
          });
          continue;
        }

        let result = 'pass';
        let reasoning = 'Policy evaluated successfully.';

        if (rule.condition === 'must_not_be_public' && (config?.public_access || JSON.stringify(config).includes('0.0.0.0/0'))) {
          result = 'fail';
          reasoning = 'Resource has public access or allows unrestricted ingress.';
        } else if (rule.condition === 'must_be_encrypted' && !config?.encrypted) {
          result = 'fail';
          reasoning = 'Encryption is not enabled on the resource.';
        } else if (rule.condition === 'must_have_tag') {
          const tags = config?.tags || {};
          if (!tags[rule.value]) {
            result = 'fail';
            reasoning = `Required tag "${rule.value}" not found.`;
          }
        } else if (rule.condition === 'must_be_in_region' && config?.region === rule.value) {
          result = 'fail';
          reasoning = `Resource is in restricted region "${config.region}".`;
        } else if (rule.condition === 'max_instance_size' && config?.timeout > parseInt(rule.value)) {
          result = 'fail';
          reasoning = `Timeout ${config.timeout} exceeds maximum ${rule.value}.`;
        }

        if (result === 'pass') passed++;
        else failed++;

        evaluations.push({
          change_request_id: cr.id,
          policy_id: policy.id,
          result,
          reasoning,
        });
      }

      const decision = cr.status === 'blocked' || cr.status === 'rejected' ? 'rejected' : cr.status === 'auto_approved' || cr.status === 'approved' ? 'approved' : 'escalated';
      const execStatus = cr.status === 'approved' || cr.status === 'auto_approved' ? 'executed' : cr.status === 'blocked' ? 'cancelled' : 'pending';

      ledgerEntries.push({
        change_request_id: cr.id,
        intent_summary: cr.description,
        agent_plan: cr.agent_name ? `${cr.agent_name} requested: ${cr.title}` : `Manual request: ${cr.title}`,
        policies_evaluated: (policies || []).length,
        policies_passed: passed,
        policies_failed: failed,
        final_decision: decision,
        decision_reasoning: `Risk level: ${cr.risk_level}. ${failed} policy failures detected. Status: ${cr.status}.`,
        execution_status: execStatus,
      });
    }

    await supabase.from('policy_evaluations').insert(evaluations);
    await supabase.from('reasoning_ledger').insert(ledgerEntries);

    return new Response(JSON.stringify({ 
      message: 'Seeded successfully', 
      policies: policies?.length, 
      change_requests: crs?.length,
      evaluations: evaluations.length,
      ledger_entries: ledgerEntries.length,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
