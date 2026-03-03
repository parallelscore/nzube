import { useEnvironment } from "@/hooks/useEnvironment";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Globe } from "lucide-react";

export function EnvironmentSwitcher() {
  const { environments, selectedEnvironmentId, setSelectedEnvironmentId } = useEnvironment();

  return (
    <Select
      value={selectedEnvironmentId || "all"}
      onValueChange={(v) => setSelectedEnvironmentId(v === "all" ? null : v)}
    >
      <SelectTrigger className="w-auto h-8 gap-2 bg-secondary border-border text-sm px-3">
        <Globe className="h-3.5 w-3.5 text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All Environments</SelectItem>
        {environments.map((env) => (
          <SelectItem key={env.id} value={env.id}>
            <span className="flex items-center gap-2">
              <span
                className="inline-block w-2 h-2 rounded-full"
                style={{ backgroundColor: env.color || "#6366F1" }}
              />
              {env.display_name || env.name}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
