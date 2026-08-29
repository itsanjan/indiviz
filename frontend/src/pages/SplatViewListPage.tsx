import { useState } from "react";
import { Link } from "react-router-dom";
import { useCreateDiagram, useDiagrams } from "../api/hooks";

export default function SplatViewListPage() {
  const { data: diagrams, isLoading } = useDiagrams();
  const createDiagram = useCreateDiagram();
  const [name, setName] = useState("");

  const splatDiagrams = diagrams?.filter((d) => d.mode === "splat") ?? [];

  return (
    <div>
      <h1>3D View</h1>
      <p style={{ color: "#71717a", marginTop: 0 }}>
        Equipment rendered as procedurally generated Gaussian splats, with color and glow driven by each device's
        live tag value.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          createDiagram.mutate({ name, mode: "splat", canvas_data: { devices: [] } });
          setName("");
        }}
        style={{ display: "flex", gap: "0.5rem", margin: "1rem 0" }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New 3D scene name" />
        <button type="submit">Create</button>
      </form>

      {isLoading && <p>Loading…</p>}
      <ul className="list">
        {splatDiagrams.map((d) => (
          <li key={d.id}>
            <Link to={`/process-views/${d.id}`}>{d.name}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
