import { useQuery } from "@tanstack/react-query";
import { API_BASE } from "../api/client";

/** Polls the backend health endpoint so the UI can show live connection status. */
export function useBackendStatus() {
  const { isSuccess, isError } = useQuery({
    queryKey: ["health"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/api/health`);
      if (!res.ok) throw new Error(`health check failed: ${res.status}`);
      return res.json();
    },
    refetchInterval: 10_000,
    retry: false,
  });

  return { connected: isSuccess, checked: isSuccess || isError };
}
