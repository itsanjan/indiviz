import { useState } from "react";
import { useAssets, useCreateAsset, useCreateTag, useDeleteTag, useTags } from "../api/hooks";
import type { DataType, SourceType } from "../api/types";

function TagSourceFields({
  sourceType,
  config,
  setConfig,
}: {
  sourceType: SourceType;
  config: Record<string, string>;
  setConfig: (c: Record<string, string>) => void;
}) {
  const set = (k: string, v: string) => setConfig({ ...config, [k]: v });

  if (sourceType === "mock") {
    return (
      <>
        <input placeholder="min" value={config.min ?? ""} onChange={(e) => set("min", e.target.value)} style={{ width: 70 }} />
        <input placeholder="max" value={config.max ?? ""} onChange={(e) => set("max", e.target.value)} style={{ width: 70 }} />
        <input
          placeholder="interval (s)"
          value={config.interval_seconds ?? ""}
          onChange={(e) => set("interval_seconds", e.target.value)}
          style={{ width: 90 }}
        />
      </>
    );
  }
  if (sourceType === "opcua") {
    return (
      <>
        <input placeholder="node_id (e.g. ns=2;i=2)" value={config.node_id ?? ""} onChange={(e) => set("node_id", e.target.value)} />
        <input placeholder="endpoint_url (optional)" value={config.endpoint_url ?? ""} onChange={(e) => set("endpoint_url", e.target.value)} />
      </>
    );
  }
  return (
    <>
      <input placeholder="mqtt topic" value={config.topic ?? ""} onChange={(e) => set("topic", e.target.value)} />
    </>
  );
}

export default function AssetsPage() {
  const { data: assets } = useAssets();
  const { data: tags } = useTags();
  const createAsset = useCreateAsset();
  const createTag = useCreateTag();
  const deleteTag = useDeleteTag();

  const [assetName, setAssetName] = useState("");
  const [assetType, setAssetType] = useState("pump");

  const [tagAssetId, setTagAssetId] = useState("");
  const [tagName, setTagName] = useState("");
  const [unit, setUnit] = useState("");
  const [dataType, setDataType] = useState<DataType>("float");
  const [sourceType, setSourceType] = useState<SourceType>("mock");
  const [config, setConfig] = useState<Record<string, string>>({});

  const submitTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagAssetId || !tagName.trim()) return;
    const source_config: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(config)) {
      if (v === "") continue;
      source_config[k] = ["min", "max", "interval_seconds"].includes(k) ? Number(v) : v;
    }
    createTag.mutate({
      asset_id: tagAssetId,
      name: tagName,
      unit: unit || undefined,
      data_type: dataType,
      source_type: sourceType,
      source_config,
    });
    setTagName("");
    setUnit("");
    setConfig({});
  };

  return (
    <div>
      <h1>Assets &amp; Tags</h1>

      <section style={{ marginBottom: "2rem" }}>
        <h2>Assets</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!assetName.trim()) return;
            createAsset.mutate({ name: assetName, type: assetType, metadata_: {} });
            setAssetName("");
          }}
          style={{ display: "flex", gap: "0.5rem", margin: "0.75rem 0" }}
        >
          <input placeholder="Asset name" value={assetName} onChange={(e) => setAssetName(e.target.value)} />
          <input placeholder="Type (pump, tank, ...)" value={assetType} onChange={(e) => setAssetType(e.target.value)} />
          <button type="submit">Add asset</button>
        </form>
        <ul className="list">
          {assets?.map((a) => (
            <li key={a.id}>
              {a.name} <span style={{ color: "#71717a" }}>({a.type})</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Tags</h2>
        <form onSubmit={submitTag} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", margin: "0.75rem 0" }}>
          <select value={tagAssetId} onChange={(e) => setTagAssetId(e.target.value)}>
            <option value="">Select asset…</option>
            {assets?.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <input placeholder="Tag name" value={tagName} onChange={(e) => setTagName(e.target.value)} />
          <input placeholder="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} style={{ width: 70 }} />
          <select value={dataType} onChange={(e) => setDataType(e.target.value as DataType)}>
            <option value="float">float</option>
            <option value="int">int</option>
            <option value="bool">bool</option>
            <option value="string">string</option>
          </select>
          <select
            value={sourceType}
            onChange={(e) => {
              setSourceType(e.target.value as SourceType);
              setConfig({});
            }}
          >
            <option value="mock">mock</option>
            <option value="opcua">opcua</option>
            <option value="mqtt">mqtt</option>
          </select>
          <TagSourceFields sourceType={sourceType} config={config} setConfig={setConfig} />
          <button type="submit">Add tag</button>
        </form>

        <table className="table">
          <thead>
            <tr>
              <th>Asset</th>
              <th>Name</th>
              <th>Unit</th>
              <th>Source</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {tags?.map((t) => (
              <tr key={t.id}>
                <td>{assets?.find((a) => a.id === t.asset_id)?.name}</td>
                <td>{t.name}</td>
                <td>{t.unit}</td>
                <td>{t.source_type}</td>
                <td>
                  <button onClick={() => deleteTag.mutate(t.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
