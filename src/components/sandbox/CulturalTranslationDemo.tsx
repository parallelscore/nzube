import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Users } from "lucide-react";

const REQUESTERS = [
  { name: "Sarah Chen", title: "VP of Product", seniority: "executive", department: "Product" },
  { name: "Mike Johnson", title: "Senior Engineer", seniority: "senior", department: "Engineering" },
  { name: "Alex Rivera", title: "Intern", seniority: "intern", department: "Engineering" },
];

const SCENARIO = {
  action: "Deploy feature flag to production",
  skill: "Deployment",
};

function getOutcome(seniority: string) {
  switch (seniority) {
    case "executive":
      return {
        decision: "Auto-Approved",
        color: "bg-emerald-500/5 border-emerald-500/20",
        badge: "default" as const,
        reasoning: [
          "Requester seniority: Executive → high authority",
          "Deployment skill allows auto-approve for Director+",
          "No additional approval chain triggered",
          "Action logged to reasoning ledger with executive override flag",
        ],
      };
    case "senior":
      return {
        decision: "Approved with Notification",
        color: "bg-amber-500/5 border-amber-500/20",
        badge: "secondary" as const,
        reasoning: [
          "Requester seniority: Senior → standard authority",
          "Deployment skill requires team lead notification for Senior",
          "Notification sent to Engineering lead",
          "Action proceeds after 5-minute grace period",
        ],
      };
    case "intern":
      return {
        decision: "Escalated for Approval",
        color: "bg-destructive/5 border-destructive/20",
        badge: "destructive" as const,
        reasoning: [
          "Requester seniority: Intern → restricted authority",
          "Deployment skill blocks direct production access for Junior/Intern",
          "Request escalated to manager + team lead",
          "Action queued pending dual approval",
        ],
      };
    default:
      return { decision: "Unknown", color: "", badge: "outline" as const, reasoning: [] };
  }
}

export function CulturalTranslationDemo() {
  const [selectedRequester, setSelectedRequester] = useState<number | null>(null);
  const [result, setResult] = useState<ReturnType<typeof getOutcome> | null>(null);

  const evaluate = () => {
    if (selectedRequester === null) return;
    setResult(getOutcome(REQUESTERS[selectedRequester].seniority));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" /> Cultural Translation — Seniority-Aware Routing
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Same action, same agent — different outcomes based on who requested it.
            The Social Graph injects organizational context into every decision.
          </p>

          <div className="p-3 rounded-lg bg-muted/50 border border-border">
            <p className="text-xs text-muted-foreground">Scenario</p>
            <p className="text-sm font-medium mt-1">Action: <span className="text-primary">{SCENARIO.action}</span></p>
            <p className="text-sm text-muted-foreground">Skill: {SCENARIO.skill}</p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">Who is requesting this action?</p>
            {REQUESTERS.map((r, i) => (
              <button
                key={r.name}
                onClick={() => { setSelectedRequester(i); setResult(null); }}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  selectedRequester === i ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{r.name}</span>
                  <Badge variant="outline" className="text-xs">{r.seniority}</Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{r.title} · {r.department}</p>
              </button>
            ))}
          </div>

          <Button onClick={evaluate} disabled={selectedRequester === null} className="gap-2">
            <ArrowRight className="h-4 w-4" /> Evaluate with Social Context
          </Button>

          {result && (
            <div className={`p-4 rounded-lg border ${result.color}`}>
              <Badge variant={result.badge} className="mb-3">{result.decision}</Badge>
              <div className="space-y-2">
                {result.reasoning.map((line, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-xs text-muted-foreground font-mono mt-0.5">{i + 1}.</span>
                    <p className="text-sm">{line}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
