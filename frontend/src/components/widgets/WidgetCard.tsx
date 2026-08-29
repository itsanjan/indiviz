import type { Widget } from "../../api/types";
import ChartWidget from "./ChartWidget";
import GaugeWidget from "./GaugeWidget";
import KpiWidget from "./KpiWidget";
import "./WidgetCard.css";

export default function WidgetCard({ widget }: { widget: Widget }) {
  const tagId = widget.tag_ids[0];
  const title = (widget.config.title as string) ?? widget.type;
  if (!tagId) return null;

  return (
    <div className="widget-card">
      {widget.type === "chart" && <ChartWidget tagId={tagId} title={title} />}
      {widget.type === "gauge" && (
        <GaugeWidget
          tagId={tagId}
          title={title}
          min={widget.config.min as number}
          max={widget.config.max as number}
        />
      )}
      {widget.type === "kpi" && <KpiWidget tagId={tagId} title={title} />}
    </div>
  );
}
