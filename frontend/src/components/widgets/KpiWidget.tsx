import { useLiveTags } from "../../hooks/useLiveTags";
import "./KpiWidget.css";

export default function KpiWidget({ tagId, title, unit }: { tagId: string; title: string; unit?: string }) {
  const live = useLiveTags([tagId]);
  const reading = live[tagId];

  return (
    <div className="kpi-widget">
      <div className="kpi-title">{title}</div>
      <div className="kpi-value">
        {reading ? reading.value.toFixed(2) : "—"}
        {unit && <span className="kpi-unit">{unit}</span>}
      </div>
    </div>
  );
}
