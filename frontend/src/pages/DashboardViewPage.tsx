import { useState } from "react";
import { useParams } from "react-router-dom";
import { useAssets, useCreateWidget, useDashboard, useTags, useWidgets } from "../api/hooks";
import WidgetCard from "../components/widgets/WidgetCard";
import type { WidgetType } from "../api/types";

export default function DashboardViewPage() {
  const { id } = useParams<{ id: string }>();
  const { data: dashboard } = useDashboard(id);
  const { data: widgets } = useWidgets(id);
  const { data: tags } = useTags();
  const { data: assets } = useAssets();
  const createWidget = useCreateWidget(id!);

  const [type, setType] = useState<WidgetType>("chart");
  const [tagId, setTagId] = useState("");
  const [title, setTitle] = useState("");

  const assetName = (assetId: string) => assets?.find((a) => a.id === assetId)?.name ?? "";

  return (
    <div>
      <h1>{dashboard?.name ?? "Dashboard"}</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!tagId) return;
          createWidget.mutate({
            type,
            tag_ids: [tagId],
            config: { title: title || undefined, min: 0, max: 100 },
          });
          setTitle("");
        }}
        style={{ display: "flex", gap: "0.5rem", margin: "1rem 0", flexWrap: "wrap" }}
      >
        <select value={type} onChange={(e) => setType(e.target.value as WidgetType)}>
          <option value="chart">Chart</option>
          <option value="gauge">Gauge</option>
          <option value="kpi">KPI</option>
        </select>
        <select value={tagId} onChange={(e) => setTagId(e.target.value)}>
          <option value="">Select tag…</option>
          {tags?.map((t) => (
            <option key={t.id} value={t.id}>
              {assetName(t.asset_id)} / {t.name}
            </option>
          ))}
        </select>
        <input placeholder="Widget title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button type="submit">Add widget</button>
      </form>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
          gap: "1rem",
        }}
      >
        {widgets?.map((w) => (
          <WidgetCard key={w.id} widget={w} />
        ))}
      </div>
    </div>
  );
}
