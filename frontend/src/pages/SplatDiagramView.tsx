import { useMemo, useState } from "react";
import {
  useCreateDiagramBinding,
  useDiagramBindings,
  useTags,
  useUpdateDiagram,
} from "../api/hooks";
import { useLiveTags } from "../hooks/useLiveTags";
import GaussianSplatScene, { type SplatDeviceLive, type SplatDeviceSpec } from "../components/splat/GaussianSplatScene";
import type { DeviceType } from "../components/splat/splatGenerator";
import type { Diagram, DiagramBinding } from "../api/types";

const SOURCE_LABELS: Record<string, string> = { mock: "Mock", opcua: "OPC-UA", mqtt: "MQTT" };

function nextPosition(count: number): [number, number, number] {
  return [(count % 4) * 2.2 - 3.3, 0, Math.floor(count / 4) * 2.2];
}

export default function SplatDiagramView({ diagram, editing }: { diagram: Diagram; editing: boolean }) {
  const canvasData = diagram.canvas_data as { devices?: SplatDeviceSpec[] };
  const [devices, setDevices] = useState<SplatDeviceSpec[]>(canvasData.devices ?? []);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const { data: tags } = useTags();
  const { data: bindings } = useDiagramBindings(diagram.id);
  const createBinding = useCreateDiagramBinding(diagram.id);
  const updateDiagram = useUpdateDiagram(diagram.id);

  const boundTagId = (deviceId: string) =>
    bindings?.find((b: DiagramBinding) => b.shape_id === deviceId)?.tag_id;

  const liveTagIds = useMemo(() => (bindings ?? []).map((b) => b.tag_id).filter(Boolean), [bindings]);
  const liveReadings = useLiveTags(liveTagIds);

  const live: Record<string, SplatDeviceLive> = useMemo(() => {
    const out: Record<string, SplatDeviceLive> = {};
    for (const d of devices) {
      const tagId = boundTagId(d.id);
      if (!tagId) continue;
      const tag = tags?.find((t) => t.id === tagId);
      const reading = liveReadings[tagId];
      const min = Number(tag?.source_config?.min ?? 0);
      const max = Number(tag?.source_config?.max ?? 100);
      const value = reading?.value;
      const glow = value === undefined ? 0 : Math.min(1, Math.max(0, (value - min) / Math.max(1e-6, max - min)));
      out[d.id] = {
        glow,
        valueLabel: value !== undefined ? `${value.toFixed(2)}${tag?.unit ? ` ${tag.unit}` : ""}` : "—",
        sourceBadge: tag ? SOURCE_LABELS[tag.source_type] : "unbound",
        isLive: !!reading,
      };
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devices, bindings, tags, liveReadings]);

  const addDevice = (type: DeviceType) => {
    const id = `${type}-${Date.now()}`;
    const colors: Record<DeviceType, string> = { tank: "#22c55e", pump: "#3b82f6", pipe: "#f59e0b", box: "#a855f7" };
    setDevices((prev) => [
      ...prev,
      { id, type, label: `${type[0].toUpperCase()}${type.slice(1)} ${prev.length + 1}`, position: nextPosition(prev.length), color: colors[type] },
    ]);
    setSelectedDeviceId(id);
  };

  const save = () => {
    updateDiagram.mutate({ canvas_data: { devices } });
  };

  return (
    <div>
      {editing && (
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          <button onClick={() => addDevice("tank")}>+ Tank</button>
          <button onClick={() => addDevice("pump")}>+ Pump</button>
          <button onClick={() => addDevice("pipe")}>+ Pipe</button>
          <button onClick={save}>Save layout</button>
          <span style={{ color: "#71717a", fontSize: 13 }}>Click a device label in the scene to select it</span>
          {selectedDeviceId && (
            <select
              value={boundTagId(selectedDeviceId) ?? ""}
              onChange={(e) => {
                if (e.target.value) {
                  createBinding.mutate({ shape_id: selectedDeviceId, tag_id: e.target.value });
                }
              }}
            >
              <option value="">Bind tag to selected device…</option>
              {tags?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      <GaussianSplatScene
        devices={devices}
        live={live}
        selectedId={selectedDeviceId}
        onSelectDevice={editing ? setSelectedDeviceId : undefined}
      />
      <p style={{ color: "#71717a", fontSize: 12, marginTop: "0.5rem" }}>
        Procedurally generated Gaussian splats (synthetic point clouds, not photo-captured) — color and glow track
        each device's live tag value. Drag to orbit, scroll to zoom.
      </p>
    </div>
  );
}
