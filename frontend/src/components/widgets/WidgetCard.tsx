import type { Widget } from "../../api/types";
import { useTags } from "../../api/hooks";
import { useLiveTags } from "../../hooks/useLiveTags";
import ChartWidget from "./ChartWidget";
import GaugeWidget from "./GaugeWidget";
import KpiWidget from "./KpiWidget";
import SourceBadge from "./SourceBadge";
import "./WidgetCard.css";

export default function WidgetCard({ widget }: { widget: Widget }) {
  const tagId = widget.tag_ids[0];
  const title = (widget.config.title as string) ?? widget.type;
  const { data: tags } = useTags();
  const live = useLiveTags(tagId ? [tagId] : []);
  if (!tagId) return null;

  const tag = tags?.find((t) => t.id === tagId);

  return (
    <div className="widget-card">
      <SourceBadge sourceType={tag?.source_type} isLive={!!live[tagId]} />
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
