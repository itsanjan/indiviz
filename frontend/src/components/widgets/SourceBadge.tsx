import type { SourceType } from "../../api/types";
import "./SourceBadge.css";

const LABELS: Record<SourceType, string> = {
  mock: "Mock",
  opcua: "OPC-UA",
  mqtt: "MQTT",
};

export default function SourceBadge({
  sourceType,
  isLive,
  variant = "corner",
}: {
  sourceType: SourceType | undefined;
  isLive: boolean;
  variant?: "corner" | "inline";
}) {
  if (!sourceType) return null;

  return (
    <div
      className={`source-badge source-badge--${variant}`}
      title={
        isLive
          ? `Live value streamed via ${LABELS[sourceType]}. History is read from TimescaleDB (Postgres).`
          : `Bound to a ${LABELS[sourceType]} tag — waiting for its first live value.`
      }
    >
      <span className={`source-dot ${isLive ? "live" : "waiting"}`} />
      {LABELS[sourceType]}
    </div>
  );
}
