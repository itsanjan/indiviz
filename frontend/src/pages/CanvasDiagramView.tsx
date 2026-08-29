import {
  Background,
  Controls,
  ReactFlow,
  type Edge,
  type Node,
  type NodeChange,
  applyNodeChanges,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useMemo, useState } from "react";
import {
  useCreateDiagramBinding,
  useDiagramBindings,
  useTags,
  useUpdateDiagram,
} from "../api/hooks";
import { useLiveTags } from "../hooks/useLiveTags";
import SourceBadge from "../components/widgets/SourceBadge";
import type { Diagram, DiagramBinding } from "../api/types";

interface CanvasNode {
  id: string;
  type: string;
  x: number;
  y: number;
  label: string;
}
interface CanvasEdge {
  id: string;
  source: string;
  target: string;
}

export default function CanvasDiagramView({ diagram, editing }: { diagram: Diagram; editing: boolean }) {
  const canvasData = diagram.canvas_data as { nodes?: CanvasNode[]; edges?: CanvasEdge[] };
  const [localNodes, setLocalNodes] = useState<CanvasNode[]>(canvasData.nodes ?? []);
  const edges: CanvasEdge[] = canvasData.edges ?? [];
  const { data: tags } = useTags();
  const { data: bindings } = useDiagramBindings(diagram.id);
  const createBinding = useCreateDiagramBinding(diagram.id);
  const updateDiagram = useUpdateDiagram(diagram.id);
  const [selectedShape, setSelectedShape] = useState<string | null>(null);

  const boundTagId = (shapeId: string) =>
    bindings?.find((b: DiagramBinding) => b.shape_id === shapeId)?.tag_id;

  const liveTagIds = useMemo(
    () => (bindings ?? []).map((b) => b.tag_id).filter(Boolean),
    [bindings]
  );
  const live = useLiveTags(liveTagIds);

  const flowNodes: Node[] = localNodes.map((n) => {
    const tagId = boundTagId(n.id);
    const reading = tagId ? live[tagId] : undefined;
    const tag = tags?.find((t) => t.id === tagId);
    return {
      id: n.id,
      position: { x: n.x, y: n.y },
      data: {
        label: (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            <div>{n.label}</div>
            {reading && <div style={{ fontSize: 11, color: "#3b5b8c" }}>{reading.value.toFixed(2)}</div>}
            <SourceBadge sourceType={tag?.source_type} isLive={!!reading} variant="inline" />
          </div>
        ),
      },
      style: {
        background: selectedShape === n.id ? "#eef2f6" : "#ffffff",
        color: "#27272a",
        border: "1px solid #a1a1aa",
        borderRadius: n.type === "circle" ? 999 : 8,
        padding: 10,
      },
    };
  });

  const flowEdges: Edge[] = edges.map((e) => ({ id: e.id, source: e.source, target: e.target }));

  const onNodesChange = useCallback((changes: NodeChange[]) => {
    setLocalNodes((nodes) =>
      applyNodeChanges(
        changes,
        nodes.map((n) => ({ id: n.id, position: { x: n.x, y: n.y }, data: {} }))
      ).map((fn) => {
        const orig = nodes.find((n) => n.id === fn.id)!;
        return { ...orig, x: fn.position.x, y: fn.position.y };
      })
    );
  }, []);

  const addShape = (type: "rect" | "circle") => {
    const id = `${type}-${Date.now()}`;
    setLocalNodes((nodes) => [...nodes, { id, type, x: 80 + nodes.length * 40, y: 80, label: type }]);
  };

  const save = () => {
    updateDiagram.mutate({ canvas_data: { nodes: localNodes, edges } });
  };

  return (
    <div>
      {editing && (
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
          <button onClick={() => addShape("rect")}>+ Rectangle</button>
          <button onClick={() => addShape("circle")}>+ Circle</button>
          <button onClick={save}>Save layout</button>
          {selectedShape && (
            <select
              value={boundTagId(selectedShape) ?? ""}
              onChange={(e) => {
                if (e.target.value) {
                  createBinding.mutate({ shape_id: selectedShape, tag_id: e.target.value });
                }
              }}
            >
              <option value="">Bind tag to selected shape…</option>
              {tags?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      <div style={{ height: 480, background: "#f4f4f5", border: "1px solid #d4d4d8", borderRadius: 8 }}>
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          onNodesChange={editing ? onNodesChange : undefined}
          nodesDraggable={editing}
          onNodeClick={(_, node) => editing && setSelectedShape(node.id)}
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}
