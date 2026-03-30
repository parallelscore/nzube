import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Brain, Zap, ArrowRight, Trash2 } from "lucide-react";
import { toast } from "sonner";

const EXAMPLE_RULES = [
  "We never push to production on Fridays.",
  "Customer-facing agents must use formal language.",
  "All infrastructure changes above $500 require VP approval.",
  "Junior engineers cannot modify production databases directly.",
  "Marketing content must be reviewed before publishing to social media.",
];

function compileLocally(text: string): object {
  const lower = text.toLowerCase();
  const constraint: Record<string, any> = { type: "soft_constraint", source: text };

  if (lower.includes("never") || lower.includes("must not") || lower.includes("cannot")) {
    constraint.action = "block";
  } else if (lower.includes("must") || lower.includes("require") || lower.includes("always")) {
    constraint.action = "require";
  } else {
    constraint.action = "warn";
  }

  if (lower.includes("friday")) constraint.temporal = { day_of_week: [5] };
  if (lower.includes("weekend")) constraint.temporal = { day_of_week: [6, 0] };
  if (lower.includes("production")) constraint.environment = "production";
  if (lower.includes("staging")) constraint.environment = "staging";

  const seniorityMatch = lower.match(/\b(junior|intern|mid|senior|manager|director|executive|vp)\b/);
  if (seniorityMatch) constraint.seniority_filter = seniorityMatch[1];

  const costMatch = lower.match(/\$(\d+)/);
  if (costMatch) constraint.cost_threshold_cents = parseInt(costMatch[1]) * 100;

  return constraint;
}

export default function SCLCompiler() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const [compiled, setCompiled] = useState<object | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ["scl_rules"],
    queryFn: async () => {
      const { data, error } = await supabase.from("scl_rules").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const handleCompile = () => {
    if (!input.trim()) return;
    setIsCompiling(true);
    setTimeout(() => {
      setCompiled(compileLocally(input));
      setIsCompiling(false);
    }, 800);
  };

  const saveRule = useMutation({
    mutationFn: async () => {
      if (!compiled) return;
      const { error } = await supabase.from("scl_rules").insert([{
        natural_language: input,
        compiled_constraint: compiled as any,
        created_by: user?.id,
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scl_rules"] });
      setInput("");
      setCompiled(null);
      toast.success("SCL rule saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleRule = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await supabase.from("scl_rules").update({ active: !active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scl_rules"] });
    },
  });

  const deleteRule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("scl_rules").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scl_rules"] });
      toast.success("Rule deleted");
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Brain className="h-6 w-6 text-primary" /> Soft-Constraint Language Compiler
        </h1>
        <p className="text-muted-foreground mt-1">
          Translate your team's "ways of working" into machine-enforceable constraints
        </p>
      </div>

      {/* Compiler */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Write a constraint in natural language</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={input}
            onChange={(e) => { setInput(e.target.value); setCompiled(null); }}
            placeholder='e.g. "On our team, we never push to production on Fridays."'
            rows={3}
          />
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_RULES.map((ex) => (
              <Button key={ex} variant="outline" size="sm" onClick={() => { setInput(ex); setCompiled(null); }} className="text-xs">
                {ex.length > 45 ? ex.slice(0, 45) + "…" : ex}
              </Button>
            ))}
          </div>
          <div className="flex gap-3">
            <Button onClick={handleCompile} disabled={!input.trim() || isCompiling}>
              <Zap className="h-4 w-4 mr-2" />
              {isCompiling ? "Compiling..." : "Compile to Constraint"}
            </Button>
          </div>

          {compiled && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Natural Language</span>
                <ArrowRight className="h-4 w-4" />
                <span className="font-medium text-foreground">Compiled Constraint</span>
              </div>
              <pre className="bg-muted/50 border rounded-lg p-4 text-sm overflow-auto max-h-64 font-mono">
                {JSON.stringify(compiled, null, 2)}
              </pre>
              <Button onClick={() => saveRule.mutate()} disabled={saveRule.isPending}>
                {saveRule.isPending ? "Saving..." : "Save as Active Rule"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active Rules */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Active SCL Rules ({rules.filter((r: any) => r.active).length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Natural Language Rule</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Active</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
              ) : rules.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No SCL rules yet. Compile your first constraint above.</TableCell></TableRow>
              ) : (
                rules.map((rule: any) => {
                  const constraint = rule.compiled_constraint as Record<string, any>;
                  return (
                    <TableRow key={rule.id}>
                      <TableCell className="max-w-md">
                        <p className="text-sm">{rule.natural_language}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={constraint?.action === "block" ? "destructive" : constraint?.action === "require" ? "default" : "secondary"}>
                          {constraint?.action || "unknown"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Switch checked={rule.active} onCheckedChange={() => toggleRule.mutate({ id: rule.id, active: rule.active })} />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={() => deleteRule.mutate(rule.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
