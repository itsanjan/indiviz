import { useSystemStats } from "../api/hooks";
import { useAdminStore } from "../store/adminStore";

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #d4d4d8",
        borderRadius: 10,
        padding: "0.9rem 1rem",
        boxShadow: "0 1px 4px rgba(0, 0, 0, 0.06)",
      }}
    >
      <div style={{ fontSize: "0.75rem", color: "#71717a" }}>{label}</div>
      <div style={{ fontSize: "1.4rem", fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function formatUptime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${h}h ${m}m ${s}s`;
}

export default function SystemMonitorPage() {
  const { adminMode } = useAdminStore();
  const { data, isLoading, isError } = useSystemStats();

  if (!adminMode) {
    return <p style={{ color: "#71717a" }}>Enable admin mode from the sidebar to view this page.</p>;
  }

  return (
    <div>
      <h1>Backend Process Monitor</h1>
      <p style={{ color: "#71717a", fontSize: "0.85rem", marginTop: 0 }}>
        Live stats for the single FastAPI process backing this local-dev instance. Refreshes every 3s.
      </p>

      {isLoading && <p>Loading…</p>}
      {isError && <p style={{ color: "#b3453f" }}>Could not reach the backend.</p>}

      {data && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
            gap: "0.85rem",
            marginTop: "1rem",
          }}
        >
          <StatCard label="Uptime" value={formatUptime(data.process_uptime_seconds)} />
          <StatCard label="CPU" value={`${data.cpu_percent.toFixed(1)}%`} />
          <StatCard label="Memory (RSS)" value={`${data.memory_rss_mb.toFixed(1)} MB`} />
          <StatCard label="Memory %" value={`${data.memory_percent.toFixed(2)}%`} />
          <StatCard label="Threads" value={String(data.num_threads)} />
          <StatCard label="Asyncio tasks" value={String(data.asyncio_task_count)} />
          <StatCard label="Python" value={data.python_version} />
          <StatCard label="Database" value={data.db_connected ? "Connected" : "Unreachable"} />
          <StatCard label="WebSocket clients" value={String(data.websocket_connections)} />
        </div>
      )}
    </div>
  );
}
