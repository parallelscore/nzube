// Cost estimation for cloud resources (cents/month)
const INSTANCE_COSTS: Record<string, number> = {
  "t3.nano": 380, "t3.micro": 760, "t3.small": 1520, "t3.medium": 3040,
  "t3.large": 6080, "t3.xlarge": 12160, "t3.2xlarge": 24320,
  "m5.large": 7000, "m5.xlarge": 14000, "m5.2xlarge": 28000, "m5.4xlarge": 56000,
  "c5.large": 6200, "c5.xlarge": 12400, "c5.2xlarge": 24800,
  "r5.large": 9100, "r5.xlarge": 18200, "r5.2xlarge": 36400,
};

const RDS_COSTS: Record<string, number> = {
  "db.t3.micro": 1300, "db.t3.small": 2600, "db.t3.medium": 5200,
  "db.r5.large": 16600, "db.r5.xlarge": 33200, "db.r5.2xlarge": 66400,
};

const STORAGE_COST_PER_GB = 2; // cents/GB/month for S3

export function estimateMonthlyCost(resourceType: string, config: Record<string, unknown>): number {
  switch (resourceType) {
    case "ec2_instance": {
      const instanceType = (config.instance_type as string) || "t3.medium";
      return INSTANCE_COSTS[instanceType] || 3040;
    }
    case "rds_instance": {
      const instanceClass = (config.instance_class as string) || "db.t3.medium";
      const replicas = (config.read_replicas as number) || 0;
      const baseCost = RDS_COSTS[instanceClass] || 5200;
      return baseCost * (1 + replicas);
    }
    case "s3_bucket": {
      const storageGB = (config.estimated_storage_gb as number) || 100;
      return storageGB * STORAGE_COST_PER_GB;
    }
    case "lambda_function": {
      const invocations = (config.estimated_monthly_invocations as number) || 1000000;
      return Math.ceil(invocations / 1000000) * 20; // $0.20 per 1M
    }
    case "security_group":
    case "iam_role":
    case "vpc":
      return 0;
    case "ecs_service": {
      const tasks = (config.desired_count as number) || 1;
      const cpu = (config.cpu as number) || 256;
      const memory = (config.memory as number) || 512;
      return Math.ceil(tasks * ((cpu / 1024) * 2919 + (memory / 1024) * 320));
    }
    case "load_balancer":
      return 1620; // ~$16.20/month base
    // GitHub — free tier, costs are per-seat or actions minutes
    case "github_repository":
    case "github_branch_protection":
      return 0;
    case "github_action": {
      const minutes = (config.estimated_monthly_minutes as number) || 0;
      return Math.ceil(minutes * 0.8); // ~$0.008/min for Linux runners
    }
    // Kubernetes — compute-based
    case "k8s_deployment": {
      const replicas = (config.replicas as number) || 1;
      const cpuReq = (config.cpu_request_millicores as number) || 250;
      const memReq = (config.memory_request_mb as number) || 512;
      return Math.ceil(replicas * ((cpuReq / 1000) * 2919 + (memReq / 1024) * 320));
    }
    case "k8s_pod":
    case "k8s_service":
    case "k8s_namespace":
      return 0;
    // Stripe — no infrastructure cost
    case "stripe_api_key":
    case "stripe_webhook":
    case "stripe_refund":
      return 0;
    default:
      return 0;
  }
}

export function estimateCostDiff(
  resourceType: string,
  proposedConfig: Record<string, unknown>,
  currentConfig?: Record<string, unknown> | null
): { proposed: number; current: number; diff: number } {
  const proposed = estimateMonthlyCost(resourceType, proposedConfig);
  const current = currentConfig ? estimateMonthlyCost(resourceType, currentConfig) : 0;
  return { proposed, current, diff: proposed - current };
}

export function formatCents(cents: number): string {
  const abs = Math.abs(cents);
  if (abs >= 100) {
    return `$${(cents / 100).toFixed(2)}`;
  }
  return `${cents}¢`;
}

export function formatCentsShort(cents: number): string {
  if (Math.abs(cents) >= 100000) {
    return `$${(cents / 100).toFixed(0)}`;
  }
  return `$${(cents / 100).toFixed(2)}`;
}
