import { useEffect, useState } from "react";
import { WS_BASE } from "../api/client";
import type { Reading } from "../api/types";

export interface LiveMessage extends Reading {
  receivedAt: number;
}

/**
 * Like useLiveTags, but keeps a rolling log of every message received instead
 * of collapsing to the latest value per tag — for admin pages that want to
 * watch the raw message stream go by rather than just the current value.
 */
export function useLiveMessageFeed(tagIds: string[], limit = 30): LiveMessage[] {
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const idsKey = tagIds.join(",");

  useEffect(() => {
    setMessages([]);
    if (tagIds.length === 0) return;

    const ws = new WebSocket(`${WS_BASE}/ws/tags`);

    ws.onopen = () => {
      ws.send(JSON.stringify({ action: "subscribe", tag_ids: tagIds }));
    };

    ws.onmessage = (event) => {
      const reading: Reading = JSON.parse(event.data);
      setMessages((prev) => [{ ...reading, receivedAt: Date.now() }, ...prev].slice(0, limit));
    };

    return () => {
      ws.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, limit]);

  return messages;
}
