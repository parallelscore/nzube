import { useState } from "react";
import { ShieldCheck, ChevronDown, ChevronUp, Fingerprint, Clock, Bot, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { format } from "date-fns";

interface IntentPayload {
  trigger_source?: string;
  objective?: string;
  action?: string;
  model_version?: string;
  [key: string]: unknown;
}

interface VerifiedIntentBadgeProps {
  intentPayload: IntentPayload | null;
  intentHash: string | null;
  intentSignature: string | null;
  signingAgentId: string | null;
  agentName?: string;
  timestamp?: string;
  compact?: boolean;
}

export function VerifiedIntentBadge({
  intentPayload,
  intentHash,
  intentSignature,
  signingAgentId,
  agentName,
  timestamp,
  compact = false,
}: VerifiedIntentBadgeProps) {
  const [expanded, setExpanded] = useState(false);
  const isVerified = !!intentHash && !!intentSignature;

  if (!intentPayload && !intentHash) return null;

  if (compact) {
    return (
      <Badge
        variant="outline"
        className={`gap-1 text-[10px] cursor-pointer ${
          isVerified
            ? "bg-success/10 text-success border-success/30"
            : "bg-warning/10 text-warning border-warning/30"
        }`}
        onClick={() => setExpanded(!expanded)}
      >
        {isVerified ? <ShieldCheck className="h-3 w-3" /> : <Fingerprint className="h-3 w-3" />}
        {isVerified ? "Verified" : "Unsigned"}
      </Badge>
    );
  }

  return (
    <div className="space-y-2">
      <button
        onClick={() => setExpanded(!expanded)}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg border w-full text-left transition-colors ${
          isVerified
            ? "bg-success/5 border-success/20 hover:bg-success/10"
            : "bg-warning/5 border-warning/20 hover:bg-warning/10"
        }`}
      >
        {isVerified ? (
          <ShieldCheck className="h-4 w-4 text-success shrink-0" />
        ) : (
          <Fingerprint className="h-4 w-4 text-warning shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-medium ${isVerified ? "text-success" : "text-warning"}`}>
            {isVerified ? "Verified Signature" : "Unsigned Intent"}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {isVerified
              ? "Cryptographically verified agent intent"
              : "No cryptographic signature attached"}
          </p>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
        )}
      </button>

      {expanded && (
        <Card className="bg-secondary/50 border-border">
          <CardContent className="p-4 space-y-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Flight Data Recorder
            </h4>

            {intentPayload && (
              <div className="space-y-2">
                {intentPayload.trigger_source && (
                  <div className="flex items-start gap-2">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Trigger</p>
                      <p className="text-sm text-foreground">{intentPayload.trigger_source}</p>
                    </div>
                  </div>
                )}
                {intentPayload.objective && (
                  <div className="flex items-start gap-2">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Objective</p>
                      <p className="text-sm text-foreground">{intentPayload.objective}</p>
                    </div>
                  </div>
                )}
                {intentPayload.action && (
                  <div className="flex items-start gap-2">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Action</p>
                      <p className="text-sm text-foreground">{intentPayload.action}</p>
                    </div>
                  </div>
                )}
                {intentPayload.model_version && (
                  <div className="flex items-start gap-2">
                    <Bot className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase">Model</p>
                      <p className="text-sm text-foreground font-mono">{intentPayload.model_version}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {agentName && (
              <div className="flex items-start gap-2">
                <Bot className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Signing Agent</p>
                  <p className="text-sm text-foreground font-mono">{agentName}</p>
                </div>
              </div>
            )}

            {timestamp && (
              <div className="flex items-start gap-2">
                <Clock className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase">Signed At</p>
                  <p className="text-sm text-foreground">{format(new Date(timestamp), "PPpp")}</p>
                </div>
              </div>
            )}

            {isVerified && (
              <div className="space-y-2 pt-2 border-t border-border">
                <h5 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Cryptographic Proof
                </h5>
                <div className="space-y-1">
                  <div>
                    <p className="text-[10px] text-muted-foreground">SHA-256 Hash</p>
                    <p className="text-xs font-mono text-foreground/70 break-all bg-background/50 p-1.5 rounded">
                      {intentHash}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">HMAC Signature</p>
                    <p className="text-xs font-mono text-foreground/70 break-all bg-background/50 p-1.5 rounded">
                      {intentSignature}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
