import { Badge } from "@/components/ui/badge";
import { useEnvironment, type Environment } from "@/hooks/useEnvironment";

export function EnvironmentBadge({ environmentId, size = "default" }: { environmentId: string | null; size?: "default" | "sm" }) {
  const { environments } = useEnvironment();

  if (!environmentId) return null;

  const env = environments.find((e) => e.id === environmentId);
  if (!env) return null;

  return (
    <Badge
      variant="outline"
      className={`${size === "sm" ? "text-[10px] px-1.5 py-0" : "text-xs"} border`}
      style={{ borderColor: env.color || "#6366F1", color: env.color || "#6366F1" }}
    >
      {env.icon} {env.display_name || env.name}
    </Badge>
  );
}

export function EnvironmentChips({
  environmentIds,
  allLabel = "All environments",
}: {
  environmentIds: string[] | null;
  allLabel?: string;
}) {
  const { environments } = useEnvironment();

  if (!environmentIds || environmentIds.length === 0) {
    return <span className="text-xs text-muted-foreground italic">{allLabel}</span>;
  }

  return (
    <div className="flex gap-1 flex-wrap">
      {environmentIds.map((id) => (
        <EnvironmentBadge key={id} environmentId={id} size="sm" />
      ))}
    </div>
  );
}
