import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { logAuditEvent } from "@/lib/audit";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ReportTemplateCard } from "@/components/reports/ReportTemplateCard";
import { ReportViewer } from "@/components/reports/ReportViewer";
import { generateSOC2Report, generateISO27001Report, generateCustomReport } from "@/lib/report-generators";
import { ShieldCheck, Lock, FileText, Eye, Clock } from "lucide-react";
import { format } from "date-fns";

const TEMPLATE_LABELS: Record<string, string> = {
  soc2: "SOC2 Change Management",
  iso27001: "ISO 27001 Access Control",
  custom: "Custom Governance",
};

export default function Reports() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [previousReports, setPreviousReports] = useState<any[]>([]);
  const [viewingReport, setViewingReport] = useState<any | null>(null);
  const [generating, setGenerating] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchPreviousReports();
  }, []);

  useEffect(() => {
    const viewId = searchParams.get("view");
    if (viewId && previousReports.length > 0) {
      const found = previousReports.find(r => r.id === viewId);
      if (found) setViewingReport(found);
    }
  }, [searchParams, previousReports]);

  const fetchPreviousReports = async () => {
    const { data } = await supabase
      .from("generated_reports")
      .select("*")
      .order("generated_at", { ascending: false })
      .limit(50);
    setPreviousReports(data || []);
    setLoading(false);
  };

  const handleGenerate = async (templateType: "soc2" | "iso27001" | "custom", startDate: Date, endDate: Date) => {
    if (!user) return;
    setGenerating(templateType);

    try {
      const generators = { soc2: generateSOC2Report, iso27001: generateISO27001Report, custom: generateCustomReport };
      const reportData = await generators[templateType](startDate, endDate, user.email || "unknown");

      const { data, error } = await supabase.from("generated_reports").insert({
        template_type: templateType,
        report_data: reportData as any,
        date_range_start: format(startDate, "yyyy-MM-dd"),
        date_range_end: format(endDate, "yyyy-MM-dd"),
        generated_by: user.id,
      }).select().single();

      if (error) throw error;

      await logAuditEvent({
        action: "report_exported",
        actorId: user.id,
        actorType: "user",
        resourceType: "report",
        resourceId: data.id,
        details: { template_type: templateType, date_range: `${format(startDate, "yyyy-MM-dd")} to ${format(endDate, "yyyy-MM-dd")}` },
      });

      toast({ title: "Report generated", description: `${TEMPLATE_LABELS[templateType]} report is ready.` });
      setViewingReport(data);
      setSearchParams({ view: data.id });
      fetchPreviousReports();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setGenerating(null);
    }
  };

  const handleViewReport = (report: any) => {
    setViewingReport(report);
    setSearchParams({ view: report.id });
  };

  const handleBack = () => {
    setViewingReport(null);
    setSearchParams({});
  };

  if (viewingReport) {
    return <ReportViewer report={viewingReport} onBack={handleBack} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Reports</h1>
        <p className="text-sm text-muted-foreground">Generate compliance evidence and governance reports</p>
      </div>

      {/* Template Cards */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Generate Report</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ReportTemplateCard
            title="SOC2 Change Management Report"
            description="Evidence of governed change management process including policy enforcement, approval workflows, and audit trails."
            icon={<ShieldCheck className="h-5 w-5" />}
            loading={generating === "soc2"}
            onGenerate={(s, e) => handleGenerate("soc2", s, e)}
          />
          <ReportTemplateCard
            title="ISO 27001 Access Control Report"
            description="Evidence of access control implementation including agent authorization, role-based approvals, and policy compliance."
            icon={<Lock className="h-5 w-5" />}
            loading={generating === "iso27001"}
            onGenerate={(s, e) => handleGenerate("iso27001", s, e)}
          />
          <ReportTemplateCard
            title="Custom Governance Report"
            description="Build a custom report with selected metrics and date range."
            icon={<FileText className="h-5 w-5" />}
            loading={generating === "custom"}
            onGenerate={(s, e) => handleGenerate("custom", s, e)}
          />
        </div>
      </div>

      {/* Previous Reports */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-base text-foreground flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            Previous Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground text-center py-8 animate-pulse">Loading...</p>
          ) : previousReports.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No reports generated yet. Choose a template above to get started.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Date Range</TableHead>
                  <TableHead>Generated At</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {previousReports.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium text-foreground">{TEMPLATE_LABELS[r.template_type] || r.template_type}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(r.date_range_start), "MMM d")} — {format(new Date(r.date_range_end), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">{format(new Date(r.generated_at), "MMM d, yyyy h:mm a")}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => handleViewReport(r)}>
                        <Eye className="h-4 w-4 mr-1" /> View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
