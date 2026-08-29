import ReactECharts from "echarts-for-react";
import { useLiveTags } from "../../hooks/useLiveTags";

export default function GaugeWidget({
  tagId,
  title,
  min = 0,
  max = 100,
}: {
  tagId: string;
  title: string;
  min?: number;
  max?: number;
}) {
  const live = useLiveTags([tagId]);
  const value = live[tagId]?.value ?? min;

  const option = {
    backgroundColor: "transparent",
    title: { text: title, top: 0, left: "center", textStyle: { color: "#27272a", fontSize: 13 } },
    series: [
      {
        type: "gauge",
        min,
        max,
        progress: { show: true, width: 12 },
        axisLine: { lineStyle: { width: 12 } },
        axisLabel: { color: "#71717a" },
        pointer: { show: true },
        detail: { valueAnimation: true, color: "#27272a", fontSize: 20 },
        data: [{ value: Number(value.toFixed(2)) }],
      },
    ],
  };

  return <ReactECharts option={option} style={{ height: 220 }} />;
}
