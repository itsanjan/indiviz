import { useMemo, useRef, useState } from "react";
import { API_BASE, uploadDiagramAsset } from "../api/client";
import {
  useCreateDiagramBinding,
  useDiagramBindings,
  useTags,
  useUpdateDiagram,
} from "../api/hooks";
import { useLiveTags } from "../hooks/useLiveTags";
import SourceBadge from "../components/widgets/SourceBadge";
import type { Diagram, DiagramBinding } from "../api/types";

interface Marker {
  id: string;
  x: number;
  y: number;
}

export default function ImportedDiagramView({ diagram, editing }: { diagram: Diagram; editing: boolean }) {
  const canvasData = diagram.canvas_data as { markers?: Marker[] };
  const [markers, setMarkers] = useState<Marker[]>(canvasData.markers ?? []);
  const [selectedMarker, setSelectedMarker] = useState<string | null>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const { data: tags } = useTags();
  const { data: bindings } = useDiagramBindings(diagram.id);
  const createBinding = useCreateDiagramBinding(diagram.id);
  const updateDiagram = useUpdateDiagram(diagram.id);

  const boundTagId = (shapeId: string) =>
    bindings?.find((b: DiagramBinding) => b.shape_id === shapeId)?.tag_id;

  const liveTagIds = useMemo(() => (bindings ?? []).map((b) => b.tag_id).filter(Boolean), [bindings]);
  const live = useLiveTags(liveTagIds);

  const handleUpload = async (file: File) => {
    const { url } = await uploadDiagramAsset(file);
    updateDiagram.mutate({ background_asset_url: url });
  };

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editing || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = `marker-${Date.now()}`;
    setMarkers((m) => [...m, { id, x, y }]);
    setSelectedMarker(id);
  };

  const save = () => {
    updateDiagram.mutate({ canvas_data: { markers } });
  };

  return (
    <div>
      {editing && (
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem", alignItems: "center" }}>
          <input
            type="file"
            accept="image/svg+xml,image/png,image/jpeg"
            onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
          />
          <span style={{ color: "#71717a", fontSize: 13 }}>Click the image to place a tag marker</span>
          <button onClick={save}>Save markers</button>
          {selectedMarker && (
            <select
              value={boundTagId(selectedMarker) ?? ""}
              onChange={(e) => {
                if (e.target.value) {
                  createBinding.mutate({ shape_id: selectedMarker, tag_id: e.target.value });
                }
              }}
            >
              <option value="">Bind tag to selected marker…</option>
              {tags?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      <div
        ref={imgRef}
        onClick={handleImageClick}
        style={{
          position: "relative",
          minHeight: 480,
          background: diagram.background_asset_url ? `#f4f4f5 url(${API_BASE}${diagram.background_asset_url}) no-repeat center / contain` : "#f4f4f5",
          border: "1px solid #d4d4d8",
          borderRadius: 8,
          cursor: editing ? "crosshair" : "default",
        }}
      >
        {!diagram.background_asset_url && (
          <div style={{ padding: "2rem", color: "#71717a" }}>Upload a diagram image to get started.</div>
        )}
        {markers.map((m) => {
          const tagId = boundTagId(m.id);
          const reading = tagId ? live[tagId] : undefined;
          const tag = tags?.find((t) => t.id === tagId);
          return (
            <div
              key={m.id}
              onClick={(e) => {
                e.stopPropagation();
                editing && setSelectedMarker(m.id);
              }}
              style={{
                position: "absolute",
                left: m.x,
                top: m.y,
                transform: "translate(-50%, -50%)",
                background: selectedMarker === m.id ? "#eef2f6" : "#ffffff",
                border: "2px solid #3b5b8c",
                borderRadius: "50%",
                width: 14,
                height: 14,
              }}
              title={tag?.name}
            >
              {tagId && (
                <div
                  style={{
                    position: "absolute",
                    top: 16,
                    left: "50%",
                    transform: "translateX(-50%)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 2,
                    whiteSpace: "nowrap",
                  }}
                >
                  {reading && <div style={{ fontSize: 11, color: "#3b5b8c" }}>{reading.value.toFixed(2)}</div>}
                  <SourceBadge sourceType={tag?.source_type} isLive={!!reading} variant="inline" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
