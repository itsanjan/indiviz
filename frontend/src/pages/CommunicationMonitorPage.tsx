import { useCommunicationStats } from "../api/hooks";
import { useAdminStore } from "../store/adminStore";
import type { SourceTypeSummary } from "../api/types";

const SOURCE_LABELS: Record<string, string> = {
  mock: "Mock",
  opcua: "OPC-UA",
  mqtt: "MQTT",
};

const STATUS_COLORS: Record<string, string> = {
  running: "#3ecf8e",
  starting: "#a1a1aa",
  error: "#e0554f",
  stopped: "#a1a1aa",
  unknown: "#a1a1aa",
};

function SummaryCard({ summary }: { summary: SourceTypeSummary }) {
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
      <div style={{ fontWeight: 700, marginBottom: "0.4rem" }}>{SOURCE_LABELS[summary.source_type] ?? summary.source_type}</div>
      <div style={{ fontSize: "0.8rem", color: "#71717a" }}>
        {summary.running_count}/{summary.tag_count} running
        {summary.error_count > 0 && <span style={{ color: "#e0554f" }}> &middot; {summary.error_count} error(s)</span>}
      </div>
      <div style={{ fontSize: "0.8rem", color: "#71717a" }}>{summary.total_messages} messages total</div>
    </div>
  );
}

function timeAgo(seconds: number | null): string {
  if (seconds === null) return "never";
  if (seconds < 60) return `${seconds.toFixed(0)}s ago`;
  return `${(seconds / 60).toFixed(1)}m ago`;
}

export default function CommunicationMonitorPage() {
  const { adminMode } = useAdminStore();
  const { data, isLoading, isError } = useCommunicationStats();

  if (!adminMode) {
    return <p style={{ color: "#71717a" }}>Enable admin mode from the sidebar to view this page.</p>;
  }

  return (
    <div>
      <h1>Communication Monitor</h1>
      <p style={{ color: "#71717a", fontSize: "0.85rem", marginTop: 0 }}>
        Per-tag status for every mock/OPC-UA/MQTT data-source task. Counts are process-local since the backend
        started, not durable metrics. Refreshes every 3s.
      </p>

      {isLoading && <p>Loading…</p>}
      {isError && <p style={{ color: "#b3453f" }}>Could not reach the backend.</p>}

      {data && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "0.85rem", margin: "1rem 0 1.5rem" }}>
            {data.summary.map((s) => (
              <SummaryCard key={s.source_type} summary={s} />
            ))}
          </div>

          <table className="table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Tag</th>
                <th>Source</th>
                <th>Status</th>
                <th>Messages</th>
                <th>Last message</th>
                <th>Subscribers</th>
              </tr>
            </thead>
            <tbody>
              {data.tags.map((t) => (
                <tr key={t.tag_id}>
                  <td>{t.asset_name}</td>
                  <td>{t.tag_name}</td>
                  <td>{SOURCE_LABELS[t.source_type] ?? t.source_type}</td>
                  <td>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: "50%",
                          background: STATUS_COLORS[t.status] ?? "#a1a1aa",
                          display: "inline-block",
                        }}
                      />
                      {t.status}
                    </span>
                    {t.error && (
                      <div style={{ fontSize: "0.7rem", color: "#e0554f", maxWidth: 220 }}>{t.error}</div>
                    )}
                  </td>
                  <td>{t.message_count}</td>
                  <td>{timeAgo(t.seconds_since_last_message)}</td>
                  <td>{t.subscriber_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
