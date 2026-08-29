import { useState } from "react";
import { Link } from "react-router-dom";
import { useCreateDiagram, useDiagrams } from "../api/hooks";
import type { DiagramMode } from "../api/types";

export default function ProcessViewListPage() {
  const { data: diagrams, isLoading } = useDiagrams();
  const createDiagram = useCreateDiagram();
  const [name, setName] = useState("");
  const [mode, setMode] = useState<DiagramMode>("canvas");

  return (
    <div>
      <h1>Process Views</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          createDiagram.mutate({
            name,
            mode,
            canvas_data:
              mode === "canvas" ? { nodes: [], edges: [] } : mode === "splat" ? { devices: [] } : { markers: [] },
          });
          setName("");
        }}
        style={{ display: "flex", gap: "0.5rem", margin: "1rem 0" }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New process view name" />
        <select value={mode} onChange={(e) => setMode(e.target.value as DiagramMode)}>
          <option value="canvas">Canvas editor</option>
          <option value="imported">Imported image</option>
          <option value="splat">3D (Gaussian splat)</option>
        </select>
        <button type="submit">Create</button>
      </form>

      {isLoading && <p>Loading…</p>}
      <ul className="list">
        {diagrams?.map((d) => (
          <li key={d.id}>
            <Link to={`/process-views/${d.id}`}>
              {d.name} <span style={{ color: "#71717a" }}>({d.mode})</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
