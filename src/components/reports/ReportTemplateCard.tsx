import { useState } from "react";
import { format, subDays } from "date-fns";
import { CalendarIcon, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

interface ReportTemplateCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  loading?: boolean;
  onGenerate: (startDate: Date, endDate: Date) => void;
}

export function ReportTemplateCard({ title, description, icon, loading, onGenerate }: ReportTemplateCardProps) {
  const [startDate, setStartDate] = useState<Date>(subDays(new Date(), 30));
  const [endDate, setEndDate] = useState<Date>(new Date());

  return (
    <Card className="bg-card border-border hover:border-primary/30 transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">{icon}</div>
          <div>
            <CardTitle className="text-sm font-semibold text-foreground">{title}</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">{description}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("justify-start text-left font-normal text-xs flex-1", !startDate && "text-muted-foreground")}>
                <CalendarIcon className="h-3 w-3 mr-1" />
                {startDate ? format(startDate, "MMM d, yyyy") : "Start"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={startDate} onSelect={(d) => d && setStartDate(d)} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
          <span className="text-xs text-muted-foreground">to</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("justify-start text-left font-normal text-xs flex-1", !endDate && "text-muted-foreground")}>
                <CalendarIcon className="h-3 w-3 mr-1" />
                {endDate ? format(endDate, "MMM d, yyyy") : "End"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={endDate} onSelect={(d) => d && setEndDate(d)} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>
        </div>
        <Button size="sm" className="w-full" disabled={loading} onClick={() => onGenerate(startDate, endDate)}>
          {loading ? "Generating..." : "Generate Report"}
        </Button>
      </CardContent>
    </Card>
  );
}
