import { type DashboardData } from "@/hooks/useDashboardData";
import { type WidgetType, getWidgetMeta } from "@/lib/dashboard-presets";
import { MetricWidget } from "./MetricWidget";
import { ChartWidget } from "./ChartWidget";
import { ListWidget } from "./ListWidget";
import { SpecialWidget } from "./SpecialWidget";

interface Props {
  widgetType: WidgetType;
  config: Record<string, any>;
  data: DashboardData;
}

export function WidgetRenderer({ widgetType, config, data }: Props) {
  const meta = getWidgetMeta(widgetType);

  switch (meta.category) {
    case "metric":
      return <MetricWidget widgetType={widgetType} data={data} />;
    case "chart":
      return <ChartWidget widgetType={widgetType} data={data} />;
    case "list":
      return <ListWidget widgetType={widgetType} data={data} />;
    case "special":
      return <SpecialWidget widgetType={widgetType} data={data} />;
    default:
      return <p className="text-muted-foreground text-sm">Unknown widget type</p>;
  }
}
