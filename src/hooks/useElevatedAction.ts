import { useCallback, useRef, useState } from "react";
import {
  useSocketAction,
  type ActionResponse,
} from "./useSocketAction";

const NEEDS_SUDO_RE =
  /permission denied|sudo (may be )?required|must be root|you need to be root|operation not permitted|not permitted|eacces|eperm|cannot remove|cannot create|cannot unlink|cannot open|cannot access|cannot move|cannot write|access denied/i;
const BAD_PASSWORD_RE =
  /incorrect password|sudoers|sorry|authentication failure|try again|not in the sudoers/i;

export type SudoPromptResult = {
  password: string;
  remember: boolean;
} | null;

/**
 * Shared sudo session + elevated socket calls for Ports / SSL / WebServers / FM.
 */
export function useElevatedAction() {
  const emitOnce = useSocketAction();
  const sudoSession = useRef<string | null>(null);
  const sudoResolver = useRef<((value: SudoPromptResult) => void) | null>(
    null
  );
  const [sudoOpen, setSudoOpen] = useState(false);
  const [sudoMessage, setSudoMessage] = useState("");
  const [sudoActive, setSudoActive] = useState(false);

  const askSudo = useCallback((message?: string) => {
    setSudoMessage(
      message ||
        "This action needs elevated privileges. Enter the sudo password for the SSH user."
    );
    setSudoOpen(true);
    return new Promise<SudoPromptResult>((resolve) => {
      sudoResolver.current = resolve;
    });
  }, []);

  const clearSession = useCallback(() => {
    sudoSession.current = null;
    setSudoActive(false);
  }, []);

  const runElevated = useCallback(
    async <T,>(
      event: string,
      params?: Record<string, unknown>,
      timeoutMs = 90000
    ): Promise<ActionResponse<T>> => {
      const withSession = {
        ...params,
        ...(sudoSession.current ? { sudoPassword: sudoSession.current } : {}),
      };

      let res = await emitOnce<T>(event, withSession, timeoutMs);
      const needs = (r: ActionResponse<T>) =>
        Boolean(
          r.needsSudo || (!r.success && NEEDS_SUDO_RE.test(r.error || ""))
        );

      const promptAndRetry = async (message?: string) => {
        const prompted = await askSudo(message);
        if (!prompted) {
          return {
            success: false,
            error: "Cancelled — sudo password required",
            needsSudo: true,
          } as ActionResponse<T>;
        }
        if (prompted.remember) {
          sudoSession.current = prompted.password;
          setSudoActive(true);
        } else {
          clearSession();
        }
        const retry = await emitOnce<T>(
          event,
          { ...params, sudoPassword: prompted.password },
          timeoutMs
        );
        if (
          !retry.success &&
          (retry.needsSudo || BAD_PASSWORD_RE.test(retry.error || ""))
        ) {
          clearSession();
        }
        return retry;
      };

      // No password yet — prompt when elevation is needed
      if (needs(res) && !withSession.sudoPassword) {
        clearSession();
        return promptAndRetry(res.error);
      }

      // Cached session password may be wrong / expired — re-prompt once
      if (needs(res) && withSession.sudoPassword) {
        clearSession();
        return promptAndRetry(
          res.error || "Sudo password required or expired. Try again."
        );
      }

      return res;
    },
    [askSudo, clearSession, emitOnce]
  );

  const sudoModalProps = {
    open: sudoOpen,
    message: sudoMessage,
    onCancel: () => {
      setSudoOpen(false);
      sudoResolver.current?.(null);
      sudoResolver.current = null;
    },
    onConfirm: (password: string, remember: boolean) => {
      setSudoOpen(false);
      sudoResolver.current?.({ password, remember });
      sudoResolver.current = null;
    },
  };

  return {
    emitOnce,
    runElevated,
    askSudo,
    sudoModalProps,
    sudoActive,
    clearSudoSession: clearSession,
  };
}
