import { useMemo } from "react";
import { Link } from "react-router-dom";
import { LogOut, Menu, Server, TerminalSquare } from "lucide-react";
import { useSocket } from "../../hooks/useSocket";
import { useMobileMenu } from "../../hooks/useMobileMenu";
import { useTerminal } from "../../contexts/TerminalContext";
import { Button, ThemeToggle } from "../ui";
import { cn } from "../../lib/cn";

function readSessionMeta(): { host?: string; username?: string } {
  try {
    const raw = sessionStorage.getItem("formData");
    if (!raw) return {};
    const parsed = JSON.parse(raw) as { host?: string; username?: string };
    return {
      host: parsed.host?.trim() || undefined,
      username: parsed.username?.trim() || undefined,
    };
  } catch {
    return {};
  }
}

const Header = () => {
  const { status, disconnectSSH } = useSocket();
  const { toggleMobileMenu } = useMobileMenu();
  const { open: terminalOpen, toggle: toggleTerminal } = useTerminal();
  const connected = status === "connected";
  const connecting = status === "connecting";

  const meta = useMemo(() => readSessionMeta(), [status]);
  const endpoint =
    connected && meta.host
      ? meta.username
        ? `${meta.username}@${meta.host}`
        : meta.host
      : null;

  return (
    <header className="h-14 shrink-0 z-40 border-b border-border/80 bg-surface/85 backdrop-blur-md supports-[backdrop-filter]:bg-surface/70">
      <div className="h-full px-3 sm:px-4 lg:px-5 flex items-center justify-between gap-3">
        {/* Left: nav + brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleMobileMenu}
            className="lg:hidden shrink-0"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </Button>

          <Link
            to="/dashboard"
            className="group flex items-center gap-2.5 min-w-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
          >
            <div className="relative w-8 h-8 rounded-xl bg-accent text-accent-fg flex items-center justify-center shrink-0 shadow-sm shadow-accent/20 transition-transform group-hover:scale-[1.03]">
              <Server className="w-4 h-4" />
            </div>
            <div className="min-w-0 leading-none">
              <div className="text-[15px] font-semibold tracking-tight text-fg">
                LinuxWeb
              </div>
              <div className="mt-1 text-[11px] text-muted truncate max-w-[14rem] sm:max-w-xs">
                {endpoint ? (
                  <span className="font-mono tracking-tight">{endpoint}</span>
                ) : (
                  <span>Server control panel</span>
                )}
              </div>
            </div>
          </Link>
        </div>

        {/* Right: status + tools */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div
            className={cn(
              "inline-flex items-center gap-2 h-8 px-2.5 rounded-lg border text-xs font-medium",
              connected &&
                "border-success/25 bg-success-soft/80 text-success",
              connecting &&
                "border-warning/25 bg-warning-soft/80 text-warning",
              !connected &&
                !connecting &&
                "border-border bg-surface-2 text-muted"
            )}
            title={
              connected
                ? "SSH session active"
                : connecting
                  ? "Connecting…"
                  : "Not connected"
            }
          >
            <span
              className={cn(
                "w-1.5 h-1.5 rounded-full",
                connected && "bg-success animate-pulse",
                connecting && "bg-warning animate-pulse",
                !connected && !connecting && "bg-muted"
              )}
            />
            <span className="hidden sm:inline">
              {connected
                ? "Connected"
                : connecting
                  ? "Connecting"
                  : "Offline"}
            </span>
          </div>

          <div className="flex items-center gap-0.5 p-0.5 rounded-xl border border-border bg-surface-2/80">
            {connected && (
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTerminal}
                title={terminalOpen ? "Hide terminal" : "Open terminal"}
                aria-label={terminalOpen ? "Hide terminal" : "Open terminal"}
                aria-pressed={terminalOpen}
                className={cn(
                  "rounded-lg",
                  terminalOpen && "bg-surface text-accent shadow-sm"
                )}
              >
                <TerminalSquare className="w-4 h-4" />
              </Button>
            )}

            <ThemeToggle className="rounded-lg" />

            {connected && (
              <>
                <div className="w-px h-4 bg-border mx-0.5" aria-hidden />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => disconnectSSH()}
                  title="Disconnect SSH"
                  aria-label="Disconnect SSH"
                  className="rounded-lg text-muted hover:text-danger hover:bg-danger-soft"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
