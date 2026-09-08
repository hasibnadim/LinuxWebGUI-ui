import { useCallback } from "react";
import { useSocket } from "./useSocket";

export interface ActionResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  needsSudo?: boolean;
  [key: string]: unknown;
}

/** Promise wrapper around request/reply socket actions. */
export function useSocketAction() {
  const { socket, action } = useSocket();

  return useCallback(
    <T,>(
      event: string,
      params?: Record<string, unknown>,
      timeoutMs = 60000
    ) =>
      new Promise<ActionResponse<T>>((resolve) => {
        if (!socket.current) {
          resolve({ success: false, error: "Socket not connected" });
          return;
        }

        const timer = setTimeout(() => {
          resolve({ success: false, error: "Request timed out" });
        }, timeoutMs);

        socket.current.once(event, (res: ActionResponse<T>) => {
          clearTimeout(timer);
          resolve({
            ...res,
            success: Boolean(res?.success),
          });
        });
        action(event, params);
      }),
    [socket, action]
  );
}
