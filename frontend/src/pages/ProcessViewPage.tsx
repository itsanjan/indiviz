import { useState } from "react";
import { useParams } from "react-router-dom";
import { useDiagram } from "../api/hooks";
import CanvasDiagramView from "./CanvasDiagramView";
import ImportedDiagramView from "./ImportedDiagramView";
import SplatDiagramView from "./SplatDiagramView";

export default function ProcessViewPage() {
  const { id } = useParams<{ id: string }>();
  const { data: diagram, isLoading } = useDiagram(id);
  const [editing, setEditing] = useState(false);

  if (isLoading || !diagram) return <p>Loading…</p>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <h1>{diagram.name}</h1>
        <button onClick={() => setEditing((v) => !v)}>{editing ? "Switch to live view" : "Edit diagram"}</button>
      </div>
      {diagram.mode === "canvas" && <CanvasDiagramView diagram={diagram} editing={editing} />}
      {diagram.mode === "imported" && <ImportedDiagramView diagram={diagram} editing={editing} />}
      {diagram.mode === "splat" && <SplatDiagramView diagram={diagram} editing={editing} />}
    </div>
  );
}
