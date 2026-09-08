import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface TerminalContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  /** Directory waiting to be `cd`'d into. */
  pendingCd: string | null;
  /** Increments on every openInPath call so effects always re-run. */
  cdTicket: number;
  openInPath: (dirPath: string) => void;
  /** Read+clear the pending path synchronously (via ref). */
  takePendingCd: () => string | null;
}

const TerminalContext = createContext<TerminalContextValue | undefined>(
  undefined
);

export function TerminalProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pendingCd, setPendingCd] = useState<string | null>(null);
  const [cdTicket, setCdTicket] = useState(0);
  const pendingCdRef = useRef<string | null>(null);

  const toggle = useCallback(() => setOpen((v) => !v), []);

  const openInPath = useCallback((dirPath: string) => {
    const normalized = dirPath || "/";
    pendingCdRef.current = normalized;
    setPendingCd(normalized);
    setCdTicket((t) => t + 1);
    setOpen(true);
  }, []);

  const takePendingCd = useCallback(() => {
    const value = pendingCdRef.current;
    pendingCdRef.current = null;
    setPendingCd(null);
    return value;
  }, []);

  const value = useMemo(
    () => ({
      open,
      setOpen,
      toggle,
      pendingCd,
      cdTicket,
      openInPath,
      takePendingCd,
    }),
    [open, toggle, pendingCd, cdTicket, openInPath, takePendingCd]
  );

  return (
    <TerminalContext.Provider value={value}>{children}</TerminalContext.Provider>
  );
}

export function useTerminal() {
  const ctx = useContext(TerminalContext);
  if (!ctx) throw new Error("useTerminal must be used within TerminalProvider");
  return ctx;
}
