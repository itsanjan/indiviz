import { useMemo } from "react";
import { useCommunicationStats, useTags } from "../api/hooks";
import { useLiveMessageFeed } from "../hooks/useLiveMessageFeed";
import { useAdminStore } from "../store/adminStore";
import type { SourceTypeSummary, Tag } from "../api/types";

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

function tagOrigin(tag: Tag | undefined): string {
  if (!tag) return "";
  if (tag.source_type === "mqtt") return (tag.source_config.topic as string) ?? "";
  if (tag.source_type === "opcua") return (tag.source_config.node_id as string) ?? "";
  return "";
}

function LiveFeedPanel({
  title,
  originLabel,
  tagIds,
  tagsById,
}: {
  title: string;
  originLabel: string;
  tagIds: string[];
  tagsById: Record<string, Tag>;
}) {
  const messages = useLiveMessageFeed(tagIds, 30);

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #d4d4d8",
        borderRadius: 10,
        boxShadow: "0 1px 4px rgba(0, 0, 0, 0.06)",
        overflow: "hidden",
      }}
    >
      <div style={{ padding: "0.7rem 1rem", borderBottom: "1px solid #d4d4d8", fontWeight: 700, fontSize: "0.9rem" }}>
        {title}
      </div>
      <div style={{ maxHeight: 260, overflowY: "auto", fontFamily: "ui-monospace, SFMono-Regular, monospace", fontSize: "0.78rem" }}>
        {tagIds.length === 0 && <div style={{ padding: "0.9rem 1rem", color: "#a1a1aa" }}>No tags on this source.</div>}
        {tagIds.length > 0 && messages.length === 0 && (
          <div style={{ padding: "0.9rem 1rem", color: "#a1a1aa" }}>Waiting for messages…</div>
        )}
        {messages.map((m, i) => {
          const tag = tagsById[m.tag_id];
          const origin = tagOrigin(tag);
          return (
            <div
              key={`${m.tag_id}-${m.timestamp}-${i}`}
              style={{
                display: "flex",
                gap: "0.75rem",
                padding: "0.4rem 1rem",
                borderBottom: "1px solid #ececee",
                color: i === 0 ? "#27272a" : "#52525b",
              }}
            >
              <span style={{ color: "#a1a1aa", flexShrink: 0 }}>{new Date(m.timestamp).toLocaleTimeString()}</span>
              <span style={{ flexShrink: 0 }}>{tag?.name ?? m.tag_id.slice(0, 8)}</span>
              {origin && (
                <span style={{ color: "#71717a", flexShrink: 0 }}>
                  {originLabel}={origin}
                </span>
              )}
              <span style={{ marginLeft: "auto", fontWeight: 600 }}>{m.value.toFixed(3)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CommunicationMonitorPage() {
  const { adminMode } = useAdminStore();
  const { data, isLoading, isError } = useCommunicationStats();
  const { data: tags } = useTags();

  const tagsById = useMemo(() => Object.fromEntries((tags ?? []).map((t) => [t.id, t])), [tags]);
  const mqttTagIds = useMemo(() => (tags ?? []).filter((t) => t.source_type === "mqtt").map((t) => t.id), [tags]);
  const opcuaTagIds = useMemo(() => (tags ?? []).filter((t) => t.source_type === "opcua").map((t) => t.id), [tags]);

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

          <h2 style={{ marginTop: "1.75rem" }}>Live message feeds</h2>
          <p style={{ color: "#71717a", fontSize: "0.85rem", marginTop: 0 }}>
            Streaming straight off the tags WebSocket — newest message on top.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "1rem" }}>
            <LiveFeedPanel title="MQTT" originLabel="topic" tagIds={mqttTagIds} tagsById={tagsById} />
            <LiveFeedPanel title="OPC-UA" originLabel="node" tagIds={opcuaTagIds} tagsById={tagsById} />
          </div>
        </>
      )}
    </div>
  );
}
