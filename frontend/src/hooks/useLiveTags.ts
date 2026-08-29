import { useEffect, useRef, useState } from "react";
import { WS_BASE } from "../api/client";
import type { Reading } from "../api/types";

/** Subscribes to live values for the given tag IDs over the shared tags WebSocket. */
export function useLiveTags(tagIds: string[]): Record<string, Reading> {
  const [values, setValues] = useState<Record<string, Reading>>({});
  const wsRef = useRef<WebSocket | null>(null);
  const idsKey = tagIds.join(",");

  useEffect(() => {
    if (tagIds.length === 0) return;

    const ws = new WebSocket(`${WS_BASE}/ws/tags`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ action: "subscribe", tag_ids: tagIds }));
    };

    ws.onmessage = (event) => {
      const reading: Reading = JSON.parse(event.data);
      setValues((prev) => ({ ...prev, [reading.tag_id]: reading }));
    };

    return () => {
      ws.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  return values;
}
