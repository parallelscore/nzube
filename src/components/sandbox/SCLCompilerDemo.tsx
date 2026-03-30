import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Brain, Zap, ArrowRight, CheckCircle } from "lucide-react";

const EXAMPLES = [
  { text: "On our team, we never push to production on Fridays.", label: "Temporal block" },
  { text: "Customer-facing agents must use formal language.", label: "Tone constraint" },
  { text: "All changes above $500 require VP approval.", label: "Cost escalation" },
  { text: "Junior engineers cannot modify production databases.", label: "Seniority gate" },
];

function compileDemo(text: string) {
  const lower = text.toLowerCase();
  const constraint: Record<string, any> = { type: "soft_constraint", source: text, version: "scl-v1" };

  if (lower.includes("never") || lower.includes("must not") || lower.includes("cannot")) {
    constraint.action = "block";
    constraint.enforcement = "hard";
  } else if (lower.includes("must") || lower.includes("require") || lower.includes("always")) {
    constraint.action = "require";
    constraint.enforcement = "hard";
  } else {
    constraint.action = "warn";
    constraint.enforcement = "soft";
  }

  if (lower.includes("friday")) constraint.temporal = { day_of_week: [5], window: "all_day" };
  if (lower.includes("weekend")) constraint.temporal = { day_of_week: [6, 0], window: "all_day" };
  if (lower.includes("production")) constraint.environment_filter = ["production"];
  if (lower.includes("staging")) constraint.environment_filter = ["staging"];
  if (lower.includes("formal")) constraint.tone = { style: "formal", enforce_on: ["customer_interaction", "email"] };
  if (lower.includes("customer-facing") || lower.includes("customer facing")) constraint.agent_scope = "customer_facing";

  const seniorityMatch = lower.match(/\b(junior|intern|senior|manager|director|vp|executive)\b/);
  if (seniorityMatch) constraint.seniority_gate = { max_level: seniorityMatch[1] };

  const costMatch = lower.match(/\$(\d+)/);
  if (costMatch) constraint.cost_threshold_cents = parseInt(costMatch[1]) * 100;

  const approvalMatch = lower.match(/\b(vp|director|manager|lead)\s+approval\b/i);
  if (approvalMatch) constraint.escalation = { requires_approval_from: approvalMatch[1].toLowerCase() };

  return constraint;
}

export function SCLCompilerDemo() {
  const [input, setInput] = useState("");
  const [compiled, setCompiled] = useState<object | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [simResult, setSimResult] = useState<string | null>(null);

  const handleCompile = () => {
    if (!input.trim()) return;
    setIsCompiling(true);
    setSimResult(null);
    setTimeout(() => {
      setCompiled(compileDemo(input));
      setIsCompiling(false);
    }, 600);
  };

  const simulateBlock = () => {
    if (!compiled) return;
    const c = compiled as any;
    let msg = "Simulated agent action: ";
    if (c.temporal?.day_of_week?.includes(5)) {
      msg += "Agent attempted a Friday deployment → BLOCKED by temporal constraint.";
    } else if (c.seniority_gate) {
      msg += `Junior agent attempted action → BLOCKED by seniority gate (requires above ${c.seniority_gate.max_level}).`;
    } else if (c.cost_threshold_cents) {
      msg += `Agent proposed $${c.cost_threshold_cents / 100 + 200} change → ESCALATED to ${c.escalation?.requires_approval_from || "manager"} for approval.`;
    } else if (c.tone) {
      msg += `Agent used casual language in customer email → WARNED to use formal tone.`;
    } else {
      msg += `Agent action evaluated against compiled constraint → ${c.action.toUpperCase()}.`;
    }
    setSimResult(msg);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" /> SCL Compiler — Natural Language → Machine Constraint
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Write a "way of working" in plain English. Watch it compile into a machine-enforceable constraint in real-time.
          </p>

          <Textarea
            value={input}
            onChange={(e) => { setInput(e.target.value); setCompiled(null); setSimResult(null); }}
            placeholder='Try: "On our team, we never push to production on Fridays."'
            rows={2}
          />

          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <Button key={ex.text} variant="outline" size="sm" onClick={() => { setInput(ex.text); setCompiled(null); setSimResult(null); }} className="text-xs gap-1">
                <Zap className="h-3 w-3" /> {ex.label}
              </Button>
            ))}
          </div>

          <Button onClick={handleCompile} disabled={!input.trim() || isCompiling} className="gap-2">
            <ArrowRight className="h-4 w-4" /> {isCompiling ? "Compiling..." : "Compile"}
          </Button>

          {compiled && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-500" />
                <span className="text-sm font-medium">Compiled Successfully</span>
              </div>
              <pre className="bg-muted/50 border rounded-lg p-4 text-xs overflow-auto max-h-48 font-mono">
                {JSON.stringify(compiled, null, 2)}
              </pre>
              <Button variant="secondary" size="sm" onClick={simulateBlock} className="gap-2">
                <Zap className="h-3 w-3" /> Simulate Agent Action Against This Rule
              </Button>
              {simResult && (
                <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
                  <p className="text-sm">{simResult}</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
