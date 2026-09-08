import { useEffect, useRef, useState } from "react";
import { Terminal as XTerm } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import {
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  TerminalSquare,
  X,
} from "lucide-react";
import "@xterm/xterm/css/xterm.css";
import { useSocket } from "../../hooks/useSocket";
import { useTheme } from "../../contexts/ThemeContext";
import { useTerminal } from "../../contexts/TerminalContext";
import { Button } from "../ui";
import { cn } from "../../lib/cn";

function xtermTheme(mode: "light" | "dark") {
  if (mode === "light") {
    return {
      background: "#f7f8fa",
      foreground: "#141a22",
      cursor: "#0d9488",
      cursorAccent: "#f7f8fa",
      selectionBackground: "rgba(13, 148, 136, 0.25)",
      black: "#141a22",
      red: "#dc2626",
      green: "#16a34a",
      yellow: "#ca8a04",
      blue: "#2563eb",
      magenta: "#9333ea",
      cyan: "#0d9488",
      white: "#e8eef4",
      brightBlack: "#64748b",
      brightRed: "#ef4444",
      brightGreen: "#22c55e",
      brightYellow: "#eab308",
      brightBlue: "#3b82f6",
      brightMagenta: "#a855f7",
      brightCyan: "#14b8a6",
      brightWhite: "#0f172a",
    };
  }
  return {
    background: "#0c1015",
    foreground: "#e8eef4",
    cursor: "#2dd4bf",
    cursorAccent: "#0c1015",
    selectionBackground: "rgba(45, 212, 191, 0.3)",
    black: "#0c1015",
    red: "#f87171",
    green: "#4ade80",
    yellow: "#facc15",
    blue: "#60a5fa",
    magenta: "#c084fc",
    cyan: "#2dd4bf",
    white: "#e8eef4",
    brightBlack: "#94a3b8",
    brightRed: "#fca5a5",
    brightGreen: "#86efac",
    brightYellow: "#fde047",
    brightBlue: "#93c5fd",
    brightMagenta: "#d8b4fe",
    brightCyan: "#5eead4",
    brightWhite: "#ffffff",
  };
}

function shellQuote(path: string) {
  return `'${path.replace(/'/g, `'\\''`)}'`;
}

export function TerminalPanel() {
  const { open, setOpen, cdTicket, takePendingCd } = useTerminal();
  const { theme } = useTheme();
  const { socket, status } = useSocket();
  const hostRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<XTerm | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const handledCdTicket = useRef(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [sessionKey, setSessionKey] = useState(0);
  const [sessionActive, setSessionActive] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  // Start a shell the first time the panel is shown
  useEffect(() => {
    if (open && !sessionActive) setSessionActive(true);
  }, [open, sessionActive]);

  useEffect(() => {
    if (!open) setFullscreen(false);
  }, [open]);

  // Fit / focus when the panel becomes visible again
  useEffect(() => {
    if (!open || !ready) return;
    const id = requestAnimationFrame(() => {
      try {
        fitRef.current?.fit();
        const dims = fitRef.current?.proposeDimensions();
        if (dims && socket.current) {
          socket.current.emit("term:resize", {
            cols: dims.cols,
            rows: dims.rows,
          });
        }
        termRef.current?.focus();
      } catch {
        /* ignore */
      }
    });
    return () => cancelAnimationFrame(id);
  }, [open, ready, fullscreen, socket]);

  // Clean cd — no Ctrl+C (that was corrupting the prompt)
  useEffect(() => {
    if (!open || !ready || cdTicket < 1) return;
    if (handledCdTicket.current === cdTicket) return;

    const sock = socket.current;
    if (!sock) return;

    const dir = takePendingCd();
    if (!dir) return;

    handledCdTicket.current = cdTicket;
    const timer = window.setTimeout(() => {
      sock.emit("term:input", {
        data: `cd -- ${shellQuote(dir)}\n`,
      });
      termRef.current?.focus();
    }, 120);

    return () => window.clearTimeout(timer);
  }, [open, ready, cdTicket, takePendingCd, socket]);

  useEffect(() => {
    if (!open || !fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, fullscreen]);

  // Shell session — lives until reconnect / provider unmount (not when panel is hidden)
  useEffect(() => {
    if (!sessionActive) return;

    const host = hostRef.current;
    const sock = socket.current;
    if (!host || !sock) return;

    setError("");
    setReady(false);

    const term = new XTerm({
      cursorBlink: true,
      fontSize: 13,
      fontFamily:
        '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      theme: xtermTheme(theme),
      allowProposedApi: true,
      scrollback: 5000,
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(host);

    requestAnimationFrame(() => {
      try {
        fit.fit();
      } catch {
        /* ignore */
      }
    });

    termRef.current = term;
    fitRef.current = fit;

    const onData = (chunk: string) => {
      term.write(chunk);
    };
    const onReady = () => {
      setReady(true);
      setError("");
      try {
        fit.fit();
        const dims = fit.proposeDimensions();
        if (dims) sock.emit("term:resize", { cols: dims.cols, rows: dims.rows });
      } catch {
        /* ignore */
      }
      if (open) term.focus();
    };
    const onExit = () => {
      setReady(false);
      term.writeln("\r\n\x1b[90m[session closed]\x1b[0m");
    };
    const onError = (payload: { message?: string }) => {
      setReady(false);
      setError(payload?.message || "Terminal error");
      term.writeln(
        `\r\n\x1b[31m[error] ${payload?.message || "Terminal error"}\x1b[0m`
      );
    };

    sock.on("term:data", onData);
    sock.on("term:ready", onReady);
    sock.on("term:exit", onExit);
    sock.on("term:error", onError);

    const inputDisp = term.onData((data) => {
      sock.emit("term:input", { data });
    });

    const openShell = () => {
      try {
        fit.fit();
      } catch {
        /* ignore */
      }
      const dims = fit.proposeDimensions();
      sock.emit("term:open", {
        cols: dims?.cols || 80,
        rows: dims?.rows || 24,
        term: "xterm-256color",
      });
    };
    const openTimer = window.setTimeout(openShell, 40);

    const onResize = () => {
      try {
        fit.fit();
        const d = fit.proposeDimensions();
        if (d) sock.emit("term:resize", { cols: d.cols, rows: d.rows });
      } catch {
        /* ignore */
      }
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(host);
    window.addEventListener("resize", onResize);

    return () => {
      window.clearTimeout(openTimer);
      inputDisp.dispose();
      sock.off("term:data", onData);
      sock.off("term:ready", onReady);
      sock.off("term:exit", onExit);
      sock.off("term:error", onError);
      sock.emit("term:close");
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      term.dispose();
      termRef.current = null;
      fitRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionActive, sessionKey, socket]);

  useEffect(() => {
    if (termRef.current) {
      termRef.current.options.theme = xtermTheme(theme);
    }
  }, [theme]);

  const bg = theme === "dark" ? "#0c1015" : "#f7f8fa";

  // Keep DOM mounted while a session exists so hide/show does not rebuild the shell
  if (!open && !sessionActive) return null;

  return (
    <>
      {open && !fullscreen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          aria-label="Close terminal"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={cn(
          "flex flex-col border-border bg-surface",
          !open && "hidden",
          fullscreen
            ? "fixed inset-0 z-[60] w-full border-0 shadow-2xl"
            : "fixed z-50 inset-y-0 right-0 w-[min(100vw,28rem)] border-l shadow-xl lg:static lg:z-auto lg:w-[28rem] lg:shadow-none lg:shrink-0"
        )}
      >
        <div className="h-10 shrink-0 px-3 flex items-center justify-between border-b border-border bg-surface-2">
          <div className="flex items-center gap-2 min-w-0">
            <TerminalSquare className="w-4 h-4 text-accent shrink-0" />
            <span className="text-xs font-semibold text-fg truncate">
              Terminal
              {fullscreen ? " · Full screen" : ""}
            </span>
            {status === "connected" && ready && (
              <span className="text-[10px] text-success">live</span>
            )}
            {!ready && !error && (
              <Loader2 className="w-3 h-3 animate-spin text-muted" />
            )}
          </div>
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              title={fullscreen ? "Exit full screen (Esc)" : "Full screen"}
              onClick={() => setFullscreen((v) => !v)}
              aria-label={fullscreen ? "Exit full screen" : "Full screen"}
              aria-pressed={fullscreen}
            >
              {fullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Reconnect shell"
              onClick={() => setSessionKey((k) => k + 1)}
              aria-label="Reconnect shell"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Hide terminal"
              onClick={() => {
                setFullscreen(false);
                setOpen(false);
              }}
              aria-label="Hide terminal"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {error && (
          <div className="px-3 py-2 text-xs text-danger bg-danger-soft border-b border-border">
            {error}
          </div>
        )}

        <div
          ref={hostRef}
          className="flex-1 min-h-0 p-2 overflow-hidden"
          style={{ background: bg }}
          onClick={() => termRef.current?.focus()}
        />
      </aside>
    </>
  );
}
