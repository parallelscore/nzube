import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, Shield, Bot, ArrowRight } from "lucide-react";

const DEMO_SKILLS = [
  { id: "s1", name: "Post to Social Media", tier: "org", category: "Brand Voice", risk: "high" },
  { id: "s2", name: "Modify Production Config", tier: "org", category: "Deployment", risk: "critical" },
  { id: "s3", name: "Send Customer Email", tier: "methodology", category: "Communication", risk: "medium" },
];

const DEMO_AGENTS = [
  { name: "content-writer-01", certified: ["s1", "s3"], trust: 82 },
  { name: "infra-bot-alpha", certified: ["s2"], trust: 91 },
  { name: "new-hire-agent", certified: [], trust: 30 },
];

type Result = { agent: string; skill: string; allowed: boolean; reason: string } | null;

export function SkillCertificationDemo() {
  const [selected, setSelected] = useState<{ agent: number; skill: number } | null>(null);
  const [result, setResult] = useState<Result>(null);

  const evaluate = () => {
    if (selected === null) return;
    const agent = DEMO_AGENTS[selected.agent];
    const skill = DEMO_SKILLS[selected.skill];
    const isCertified = agent.certified.includes(skill.id);
    setResult({
      agent: agent.name,
      skill: skill.name,
      allowed: isCertified,
      reason: isCertified
        ? `${agent.name} is certified for "${skill.name}" — action permitted.`
        : `${agent.name} is NOT certified for "${skill.name}" — action blocked. Requires certification from an admin.`,
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" /> Skill Certification Check
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Select an agent and a skill to see if the agent is certified to perform that action.
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Agents */}
            <div className="space-y-2">
              <p className="text-sm font-medium">1. Choose an Agent</p>
              {DEMO_AGENTS.map((agent, i) => (
                <button
                  key={agent.name}
                  onClick={() => { setSelected((s) => ({ agent: i, skill: s?.skill ?? 0 })); setResult(null); }}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    selected?.agent === i ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <Bot className="h-4 w-4" /> {agent.name}
                    </span>
                    <Badge variant="outline" className="text-xs">Trust: {agent.trust}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Certified for: {agent.certified.length > 0
                      ? DEMO_SKILLS.filter((s) => agent.certified.includes(s.id)).map((s) => s.name).join(", ")
                      : "None"}
                  </p>
                </button>
              ))}
            </div>

            {/* Skills */}
            <div className="space-y-2">
              <p className="text-sm font-medium">2. Choose a Skill</p>
              {DEMO_SKILLS.map((skill, i) => (
                <button
                  key={skill.id}
                  onClick={() => { setSelected((s) => ({ agent: s?.agent ?? 0, skill: i })); setResult(null); }}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    selected?.skill === i ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{skill.name}</span>
                    <Badge variant={skill.risk === "critical" ? "destructive" : skill.risk === "high" ? "default" : "secondary"} className="text-xs">
                      {skill.risk}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {skill.tier === "org" ? "Org DNA" : "Team Playbook"} · {skill.category}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <Button onClick={evaluate} disabled={!selected} className="gap-2">
            <ArrowRight className="h-4 w-4" /> Check Certification
          </Button>

          {result && (
            <div className={`p-4 rounded-lg border ${result.allowed ? "bg-emerald-500/5 border-emerald-500/20" : "bg-destructive/5 border-destructive/20"}`}>
              <div className="flex items-start gap-3">
                {result.allowed ? (
                  <CheckCircle className="h-5 w-5 text-emerald-500 mt-0.5" />
                ) : (
                  <XCircle className="h-5 w-5 text-destructive mt-0.5" />
                )}
                <div>
                  <p className="font-medium text-sm">{result.allowed ? "Action Permitted" : "Action Blocked"}</p>
                  <p className="text-sm text-muted-foreground mt-1">{result.reason}</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
