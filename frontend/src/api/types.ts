export type DataType = "float" | "int" | "bool" | "string";
export type SourceType = "mock" | "opcua" | "mqtt";
export type WidgetType = "chart" | "gauge" | "kpi";
export type DiagramMode = "canvas" | "imported" | "splat";

export interface Asset {
  id: string;
  name: string;
  type: string;
  parent_asset_id: string | null;
  metadata_: Record<string, unknown>;
}

export interface Tag {
  id: string;
  asset_id: string;
  name: string;
  unit: string | null;
  data_type: DataType;
  source_type: SourceType;
  source_config: Record<string, unknown>;
}

export interface Reading {
  tag_id: string;
  timestamp: string;
  value: number;
}

export interface Dashboard {
  id: string;
  name: string;
  layout: Record<string, unknown>;
}

export interface Widget {
  id: string;
  dashboard_id: string;
  type: WidgetType;
  tag_ids: string[];
  config: Record<string, unknown>;
}

export interface Diagram {
  id: string;
  name: string;
  mode: DiagramMode;
  background_asset_url: string | null;
  canvas_data: Record<string, unknown>;
}

export interface DiagramBinding {
  id: string;
  diagram_id: string;
  shape_id: string;
  tag_id: string;
}

export interface SystemStats {
  process_uptime_seconds: number;
  cpu_percent: number;
  memory_rss_mb: number;
  memory_percent: number;
  num_threads: number;
  asyncio_task_count: number;
  python_version: string;
  db_connected: boolean;
  websocket_connections: number;
}

export interface TagSourceStats {
  tag_id: string;
  tag_name: string;
  asset_name: string;
  source_type: SourceType;
  status: "starting" | "running" | "error" | "stopped" | "unknown";
  message_count: number;
  last_message_at: string | null;
  seconds_since_last_message: number | null;
  subscriber_count: number;
  error: string | null;
}

export interface SourceTypeSummary {
  source_type: SourceType;
  tag_count: number;
  running_count: number;
  error_count: number;
  total_messages: number;
}

export interface CommunicationStats {
  summary: SourceTypeSummary[];
  tags: TagSourceStats[];
}
