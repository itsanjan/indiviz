import ReactECharts from "echarts-for-react";
import { useMemo } from "react";
import { useReadings } from "../../api/hooks";
import { useLiveTags } from "../../hooks/useLiveTags";

export default function ChartWidget({ tagId, title }: { tagId: string; title: string }) {
  const { data: readings } = useReadings(tagId, 30);
  const live = useLiveTags([tagId]);

  const points = useMemo(() => {
    const historical = (readings ?? []).map((r) => [r.timestamp, r.value]);
    const latest = live[tagId];
    if (latest && !historical.some(([t]) => t === latest.timestamp)) {
      historical.push([latest.timestamp, latest.value]);
    }
    return historical;
  }, [readings, live, tagId]);

  const option = {
    backgroundColor: "transparent",
    title: { text: title, textStyle: { color: "#27272a", fontSize: 13 } },
    grid: { left: 40, right: 16, top: 40, bottom: 24 },
    xAxis: { type: "time", axisLabel: { color: "#71717a" } },
    yAxis: { type: "value", axisLabel: { color: "#71717a" } },
    series: [{ type: "line", showSymbol: false, data: points, color: "#3b5b8c" }],
  };

  return <ReactECharts option={option} style={{ height: 220 }} />;
}
