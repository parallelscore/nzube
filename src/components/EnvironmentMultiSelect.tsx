import { useEnvironment } from "@/hooks/useEnvironment";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export function EnvironmentMultiSelect({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const { environments } = useEnvironment();

  const toggle = (id: string) => {
    onChange(
      selected.includes(id)
        ? selected.filter((s) => s !== id)
        : [...selected, id]
    );
  };

  return (
    <div className="space-y-2">
      <Label className="text-xs">Applies to Environments</Label>
      <div className="flex flex-wrap gap-3">
        {environments.map((env) => (
          <label
            key={env.id}
            className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer"
          >
            <Checkbox
              checked={selected.includes(env.id)}
              onCheckedChange={() => toggle(env.id)}
            />
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ backgroundColor: env.color || "#6366F1" }}
            />
            {env.display_name || env.name}
          </label>
        ))}
      </div>
      {selected.length === 0 && (
        <p className="text-xs text-muted-foreground italic">Applies to all environments</p>
      )}
    </div>
  );
}
