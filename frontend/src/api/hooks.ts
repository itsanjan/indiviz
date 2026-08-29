import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type {
  Asset,
  CommunicationStats,
  Dashboard,
  Diagram,
  DiagramBinding,
  Reading,
  SystemStats,
  Tag,
  Widget,
} from "./types";

export function useAssets() {
  return useQuery({ queryKey: ["assets"], queryFn: () => api.get<Asset[]>("/api/assets") });
}

export function useCreateAsset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<Asset>) => api.post<Asset>("/api/assets", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assets"] }),
  });
}

export function useTags(assetId?: string) {
  return useQuery({
    queryKey: ["tags", assetId ?? "all"],
    queryFn: () => api.get<Tag[]>(assetId ? `/api/tags?asset_id=${assetId}` : "/api/tags"),
  });
}

export function useCreateTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<Tag>) => api.post<Tag>("/api/tags", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tags"] }),
  });
}

export function useDeleteTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/tags/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tags"] }),
  });
}

export function useReadings(tagId: string | undefined, minutes = 30) {
  return useQuery({
    queryKey: ["readings", tagId, minutes],
    queryFn: () => {
      const start = new Date(Date.now() - minutes * 60_000).toISOString();
      return api.get<Reading[]>(`/api/readings?tag_id=${tagId}&start=${start}`);
    },
    enabled: !!tagId,
  });
}

export function useDashboards() {
  return useQuery({ queryKey: ["dashboards"], queryFn: () => api.get<Dashboard[]>("/api/dashboards") });
}

export function useDashboard(id: string | undefined) {
  return useQuery({
    queryKey: ["dashboards", id],
    queryFn: () => api.get<Dashboard>(`/api/dashboards/${id}`),
    enabled: !!id,
  });
}

export function useCreateDashboard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<Dashboard>) => api.post<Dashboard>("/api/dashboards", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["dashboards"] }),
  });
}

export function useWidgets(dashboardId: string | undefined) {
  return useQuery({
    queryKey: ["widgets", dashboardId],
    queryFn: () => api.get<Widget[]>(`/api/dashboards/${dashboardId}/widgets`),
    enabled: !!dashboardId,
  });
}

export function useCreateWidget(dashboardId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<Widget>) =>
      api.post<Widget>(`/api/dashboards/${dashboardId}/widgets`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["widgets", dashboardId] }),
  });
}

export function useDiagrams() {
  return useQuery({ queryKey: ["diagrams"], queryFn: () => api.get<Diagram[]>("/api/diagrams") });
}

export function useDiagram(id: string | undefined) {
  return useQuery({
    queryKey: ["diagrams", id],
    queryFn: () => api.get<Diagram>(`/api/diagrams/${id}`),
    enabled: !!id,
  });
}

export function useCreateDiagram() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<Diagram>) => api.post<Diagram>("/api/diagrams", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["diagrams"] }),
  });
}

export function useUpdateDiagram(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<Diagram>) => api.patch<Diagram>(`/api/diagrams/${id}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["diagrams", id] });
      qc.invalidateQueries({ queryKey: ["diagrams"] });
    },
  });
}

export function useDiagramBindings(diagramId: string | undefined) {
  return useQuery({
    queryKey: ["diagram-bindings", diagramId],
    queryFn: () => api.get<DiagramBinding[]>(`/api/diagrams/${diagramId}/bindings`),
    enabled: !!diagramId,
  });
}

export function useCreateDiagramBinding(diagramId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { shape_id: string; tag_id: string }) =>
      api.post<DiagramBinding>(`/api/diagrams/${diagramId}/bindings`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["diagram-bindings", diagramId] }),
  });
}

export function useSystemStats() {
  return useQuery({
    queryKey: ["admin", "system"],
    queryFn: () => api.get<SystemStats>("/api/admin/system"),
    refetchInterval: 3000,
  });
}

export function useCommunicationStats() {
  return useQuery({
    queryKey: ["admin", "sources"],
    queryFn: () => api.get<CommunicationStats>("/api/admin/sources"),
    refetchInterval: 3000,
  });
}
