export type DataType = "float" | "int" | "bool" | "string";
export type SourceType = "mock" | "opcua" | "mqtt";
export type WidgetType = "chart" | "gauge" | "kpi";
export type DiagramMode = "canvas" | "imported";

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
