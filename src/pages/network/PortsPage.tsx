import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Ban,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Network,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import { useSocket } from "../../hooks/useSocket";
import { useElevatedAction } from "../../hooks/useElevatedAction";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  PageHeader,
  PageShell,
} from "../../components/ui";
import { SudoModal } from "../../components/SudoModal";
import { cn } from "../../lib/cn";

interface PortInfo {
  protocol: string;
  port: string;
  listenAddresses: string[];
  foreignAddress: string;
  state?: string;
  processId?: string;
  command?: string;
  uptime?: string;
  serviceType?: string;
  exposure?: "local" | "private" | "public";
  risk?: "low" | "medium" | "high";
  riskReason?: string;
  firewallInfo: {
    usingFirewall: boolean;
    firewallType?: string;
    rules?: string[];
  };
}

interface PortsSummary {
  totalListening: number;
  tcp: number;
  udp: number;
  publicCount: number;
  localCount: number;
  privateCount: number;
  highRisk: number;
  mediumRisk: number;
  knownServices: number;
  establishedTcp: number;
  timeWaitTcp: number;
  ssSummary?: string[];
}

interface FirewallInfo {
  usingFirewall: boolean;
  firewallType?: string;
  rules?: string[];
}

type ExposureFilter = "all" | "public" | "private" | "local";
type RiskFilter = "all" | "high" | "medium" | "low";
type ProtoFilter = "all" | "tcp" | "udp";
type FwAction = "allow" | "deny" | "delete";

function protocolBadge(protocol: string) {
  const p = protocol.toLowerCase();
  if (p.startsWith("tcp")) return "bg-accent-soft text-accent";
  if (p.startsWith("udp")) return "bg-success-soft text-success";
  return "bg-surface-2 text-muted";
}

function exposureTone(exposure?: string): "danger" | "warning" | "success" | "neutral" {
  if (exposure === "public") return "danger";
  if (exposure === "private") return "warning";
  if (exposure === "local") return "success";
  return "neutral";
}

function riskTone(risk?: string): "danger" | "warning" | "success" | "neutral" {
  if (risk === "high") return "danger";
  if (risk === "medium") return "warning";
  if (risk === "low") return "success";
  return "neutral";
}

function FirewallRuleModal({
  open,
  initialPort,
  initialProtocol,
  initialAction,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initialPort?: string;
  initialProtocol?: "tcp" | "udp";
  initialAction?: FwAction;
  busy: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    action: FwAction;
    port: number;
    protocol: "tcp" | "udp";
  }) => void;
}) {
  const [action, setAction] = useState<FwAction>(initialAction || "allow");
  const [port, setPort] = useState(initialPort || "");
  const [protocol, setProtocol] = useState<"tcp" | "udp">(
    initialProtocol || "tcp"
  );

  useEffect(() => {
    if (!open) return;
    setAction(initialAction || "allow");
    setPort(initialPort || "");
    setProtocol(initialProtocol || "tcp");
  }, [open, initialAction, initialPort, initialProtocol]);

  if (!open) return null;

  const portNum = Number(port);
  const valid = Number.isInteger(portNum) && portNum >= 1 && portNum <= 65535;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-xl shadow-xl">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-fg">Firewall rule</h2>
            <p className="text-xs text-muted mt-0.5">
              Allow or block a port for public inbound traffic
            </p>
          </div>
          <button
            type="button"
            className="p-1 rounded-md hover:bg-surface-2 text-muted"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <form
          className="p-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid || busy) return;
            onSubmit({ action, port: portNum, protocol });
          }}
        >
          <div>
            <label className="text-xs font-medium text-muted">Action</label>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {(
                [
                  ["allow", "Allow public", Check],
                  ["deny", "Block public", Ban],
                  ["delete", "Remove rule", ShieldOff],
                ] as const
              ).map(([value, label, Icon]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAction(value)}
                  className={cn(
                    "h-16 rounded-lg border text-xs flex flex-col items-center justify-center gap-1 px-2",
                    action === value
                      ? value === "deny"
                        ? "border-danger bg-danger-soft text-danger"
                        : "border-accent bg-accent-soft text-accent"
                      : "border-border bg-surface-2 text-muted hover:text-fg"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium text-muted">Port</label>
              <input
                value={port}
                onChange={(e) => setPort(e.target.value.replace(/[^\d]/g, ""))}
                placeholder="443"
                className="mt-1 w-full h-10 px-3 rounded-lg border border-border bg-surface-2 text-sm text-fg font-mono focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">Protocol</label>
              <div className="mt-1 grid grid-cols-2 gap-1.5">
                {(["tcp", "udp"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setProtocol(p)}
                    className={cn(
                      "h-10 rounded-lg border text-xs uppercase font-medium",
                      protocol === p
                        ? "border-accent bg-accent text-accent-fg"
                        : "border-border bg-surface-2 text-muted"
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-muted leading-relaxed">
            {action === "allow" &&
              "Opens this port to the public through the host firewall (UFW / firewalld / iptables)."}
            {action === "deny" &&
              "Blocks inbound public access to this port. Existing listeners may still run locally."}
            {action === "delete" &&
              "Removes matching allow/deny rules for this port from the firewall."}
          </p>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!valid || busy}>
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Shield className="w-3.5 h-3.5" />
              )}
              Apply rule
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function PortsPage() {
  const { socket, action } = useSocket();
  const { runElevated, sudoModalProps } = useElevatedAction();
  const [ports, setPorts] = useState<PortInfo[]>([]);
  const [summary, setSummary] = useState<PortsSummary | null>(null);
  const [firewall, setFirewall] = useState<FirewallInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [commandUsed, setCommandUsed] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [polling, setPolling] = useState(false);

  const [search, setSearch] = useState("");
  const [proto, setProto] = useState<ProtoFilter>("all");
  const [exposure, setExposure] = useState<ExposureFilter>("all");
  const [risk, setRisk] = useState<RiskFilter>("all");
  const [showFirewallRules, setShowFirewallRules] = useState(false);
  const [copied, setCopied] = useState("");

  const [ruleOpen, setRuleOpen] = useState(false);
  const [ruleSeed, setRuleSeed] = useState<{
    port?: string;
    protocol?: "tcp" | "udp";
    action?: FwAction;
  }>({});

  const runNet = runElevated;

  const fetchPorts = useCallback(() => {
    if (!socket.current) return;
    setLoading(true);
    setError("");

    socket.current.once(
      "network:action:netstatPorts",
      (response: {
        success?: boolean;
        data?: PortInfo[];
        summary?: PortsSummary;
        firewall?: FirewallInfo;
        commandUsed?: string;
        error?: string;
      }) => {
        setLoading(false);
        if (response.success) {
          setPorts(response.data || []);
          setSummary(response.summary || null);
          setFirewall(
            response.firewall || response.data?.[0]?.firewallInfo || null
          );
          setCommandUsed(response.commandUsed || "");
          setUpdatedAt(new Date());
        } else {
          setError(response.error || "Failed to fetch port information");
        }
      }
    );

    action("network:action:netstatPorts");
  }, [socket, action]);

  useEffect(() => {
    fetchPorts();
  }, [fetchPorts]);

  useEffect(() => {
    if (!polling) return;
    const id = setInterval(fetchPorts, 10000);
    return () => clearInterval(id);
  }, [polling, fetchPorts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ports
      .filter((p) => {
        if (proto !== "all" && !p.protocol.toLowerCase().startsWith(proto))
          return false;
        if (exposure !== "all" && p.exposure !== exposure) return false;
        if (risk !== "all" && p.risk !== risk) return false;
        if (!q) return true;
        const hay = [
          p.port,
          p.protocol,
          p.serviceType,
          p.command,
          p.processId,
          p.state,
          ...(p.listenAddresses || []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        const riskRank = { high: 0, medium: 1, low: 2 } as const;
        const ra = riskRank[a.risk || "low"];
        const rb = riskRank[b.risk || "low"];
        if (ra !== rb) return ra - rb;
        return Number(a.port) - Number(b.port);
      });
  }, [ports, search, proto, exposure, risk]);

  const insights = useMemo(() => {
    const list: Array<{
      level: "critical" | "warning" | "ok" | "info";
      title: string;
      detail: string;
    }> = [];

    const high = ports.filter((p) => p.risk === "high");
    const med = ports.filter((p) => p.risk === "medium");
    const pub = ports.filter((p) => p.exposure === "public");

    if (high.length) {
      list.push({
        level: "critical",
        title: `${high.length} high-risk public service${high.length > 1 ? "s" : ""}`,
        detail: high
          .slice(0, 4)
          .map((p) => `${p.serviceType || "port"} :${p.port}`)
          .join(", "),
      });
    }
    if (med.length) {
      list.push({
        level: "warning",
        title: `${med.length} medium-risk exposure${med.length > 1 ? "s" : ""}`,
        detail: med
          .slice(0, 4)
          .map((p) => `${p.serviceType || "port"} :${p.port}`)
          .join(", "),
      });
    }
    if (!firewall?.usingFirewall && pub.length > 0) {
      list.push({
        level: "warning",
        title: "No firewall detected",
        detail: `${pub.length} publicly bound port(s) with no UFW/firewalld/iptables detected.`,
      });
    } else if (firewall?.usingFirewall) {
      list.push({
        level: "ok",
        title: `Firewall active (${firewall.firewallType})`,
        detail: "Host firewall tooling was detected on this server.",
      });
    }
    if (summary) {
      list.push({
        level: "info",
        title: "Active TCP sessions",
        detail: `${summary.establishedTcp} established · ${summary.timeWaitTcp} TIME-WAIT`,
      });
    }
    if (!list.some((i) => i.level === "critical" || i.level === "warning")) {
      list.unshift({
        level: "ok",
        title: "No critical port risks",
        detail: "No high-risk services appear publicly bound.",
      });
    }
    return list;
  }, [ports, firewall, summary]);

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(""), 1200);
    } catch {
      /* ignore */
    }
  };

  const openRule = (
    seed?: { port?: string; protocol?: "tcp" | "udp"; action?: FwAction }
  ) => {
    setRuleSeed(seed || {});
    setRuleOpen(true);
  };

  const applyRule = async (payload: {
    action: FwAction;
    port: number;
    protocol: "tcp" | "udp";
  }) => {
    setBusy(true);
    setNotice("");
    setError("");
    const res = await runNet<{
      engine: string;
      firewall: FirewallInfo;
      output?: string;
    }>("network:action:firewall:rule", payload);
    setBusy(false);

    if (!res.success) {
      setError(res.error || "Firewall rule failed");
      return;
    }

    if (res.data?.firewall) setFirewall(res.data.firewall);
    setNotice(
      `${payload.action === "allow" ? "Allowed" : payload.action === "deny" ? "Blocked" : "Removed"} public ${payload.protocol.toUpperCase()}/${payload.port} via ${res.data?.engine || "firewall"}`
    );
    setRuleOpen(false);
    fetchPorts();
  };

  const enableUfw = async () => {
    if (
      !confirm(
        "Enable UFW? SSH (22/OpenSSH) will be allowed first to reduce lockout risk."
      )
    )
      return;
    setBusy(true);
    setError("");
    const res = await runNet<{ firewall: FirewallInfo }>(
      "network:action:firewall:enable",
      { ensureSsh: true }
    );
    setBusy(false);
    if (!res.success) {
      setError(res.error || "Failed to enable UFW");
      return;
    }
    if (res.data?.firewall) setFirewall(res.data.firewall);
    setNotice("UFW enabled (SSH allowed)");
    fetchPorts();
  };

  return (
    <PageShell>
      <PageHeader
        title="Ports & Firewall"
        description={
          commandUsed
            ? `Listening sockets and exposure analysis · source ${commandUsed}`
            : "Listening sockets, exposure risk, and firewall posture"
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openRule({ action: "allow" })}
              disabled={busy}
            >
              <Plus className="w-3.5 h-3.5" />
              Add rule
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title={polling ? "Pause auto-refresh" : "Auto-refresh every 10s"}
              onClick={() => setPolling((p) => !p)}
            >
              {polling ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={fetchPorts}
              disabled={loading}
            >
              <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
              Refresh
            </Button>
          </div>
        }
      />

      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-success/30 bg-success-soft px-3 py-2 text-sm text-success">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardDescription>Listening</CardDescription>
          <CardTitle className="mt-1 text-2xl tabular-nums">
            {summary?.totalListening ?? ports.length}
          </CardTitle>
          <p className="mt-1 text-[11px] text-muted">
            TCP {summary?.tcp ?? "—"} · UDP {summary?.udp ?? "—"}
          </p>
        </Card>
        <Card>
          <CardDescription>Public binds</CardDescription>
          <CardTitle className="mt-1 text-2xl tabular-nums text-danger">
            {summary?.publicCount ?? "—"}
          </CardTitle>
          <p className="mt-1 text-[11px] text-muted">
            Local {summary?.localCount ?? 0} · LAN {summary?.privateCount ?? 0}
          </p>
        </Card>
        <Card>
          <CardDescription>Risk findings</CardDescription>
          <CardTitle className="mt-1 text-2xl tabular-nums">
            {(summary?.highRisk ?? 0) + (summary?.mediumRisk ?? 0)}
          </CardTitle>
          <p className="mt-1 text-[11px] text-muted">
            High {summary?.highRisk ?? 0} · Medium {summary?.mediumRisk ?? 0}
          </p>
        </Card>
        <Card>
          <CardDescription>TCP sessions</CardDescription>
          <CardTitle className="mt-1 text-2xl tabular-nums">
            {summary?.establishedTcp ?? "—"}
          </CardTitle>
          <p className="mt-1 text-[11px] text-muted">
            TIME-WAIT {summary?.timeWaitTcp ?? 0}
            {updatedAt ? ` · ${updatedAt.toLocaleTimeString()}` : ""}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
        <Card className="xl:col-span-1">
          <div className="flex items-center gap-2 mb-3">
            <ShieldAlert className="w-4 h-4 text-accent" />
            <CardTitle className="text-sm">Security insights</CardTitle>
          </div>
          <div className="space-y-2">
            {insights.map((item) => (
              <div
                key={item.title}
                className={cn(
                  "rounded-lg border px-3 py-2.5",
                  item.level === "critical" && "border-danger/30 bg-danger-soft/60",
                  item.level === "warning" && "border-warning/30 bg-warning-soft/60",
                  item.level === "ok" && "border-success/30 bg-success-soft/50",
                  item.level === "info" && "border-border bg-surface-2"
                )}
              >
                <div className="flex items-start gap-2">
                  {item.level === "critical" || item.level === "warning" ? (
                    <AlertTriangle
                      className={cn(
                        "w-4 h-4 mt-0.5 shrink-0",
                        item.level === "critical" ? "text-danger" : "text-warning"
                      )}
                    />
                  ) : item.level === "ok" ? (
                    <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-success" />
                  ) : (
                    <Network className="w-4 h-4 mt-0.5 shrink-0 text-muted" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-fg">{item.title}</div>
                    <p className="mt-0.5 text-[11px] text-muted leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-border space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-fg">
                <Shield className="w-3.5 h-3.5 text-accent" />
                Firewall
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-7"
                onClick={() => setShowFirewallRules((v) => !v)}
              >
                {showFirewallRules ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
                Rules
              </Button>
            </div>
            <p className="text-xs text-muted">
              {firewall?.usingFirewall ? (
                <span className="text-success font-medium">
                  Active · {firewall.firewallType}
                </span>
              ) : (
                "No firewall tooling detected / inactive"
              )}
            </p>
            <div className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                className="h-7"
                onClick={() => openRule({ action: "allow" })}
              >
                <Plus className="w-3 h-3" /> Allow port
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="h-7"
                onClick={() => openRule({ action: "deny" })}
              >
                <Ban className="w-3 h-3" /> Block port
              </Button>
              {firewall?.firewallType === "ufw" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7"
                  disabled={busy}
                  onClick={() => void enableUfw()}
                >
                  Enable UFW
                </Button>
              )}
            </div>
            {showFirewallRules && firewall?.rules && firewall.rules.length > 0 && (
              <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-surface-2 border border-border p-2 text-[10px] text-muted font-mono whitespace-pre-wrap">
                {firewall.rules.slice(0, 40).join("\n")}
                {firewall.rules.length > 40
                  ? `\n… +${firewall.rules.length - 40} more`
                  : ""}
              </pre>
            )}
          </div>
        </Card>

        <Card className="xl:col-span-2 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search port, service, process…"
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-border bg-surface-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", "All"],
                  ["tcp", "TCP"],
                  ["udp", "UDP"],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setProto(v)}
                  className={cn(
                    "h-8 px-2.5 rounded-lg text-xs border",
                    proto === v
                      ? "bg-accent text-accent-fg border-accent"
                      : "bg-surface-2 text-muted border-border hover:text-fg"
                  )}
                >
                  {label}
                </button>
              ))}
              {(
                [
                  ["all", "Any bind"],
                  ["public", "Public"],
                  ["private", "LAN"],
                  ["local", "Local"],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setExposure(v)}
                  className={cn(
                    "h-8 px-2.5 rounded-lg text-xs border",
                    exposure === v
                      ? "bg-surface text-fg border-accent"
                      : "bg-surface-2 text-muted border-border hover:text-fg"
                  )}
                >
                  {label}
                </button>
              ))}
              {(
                [
                  ["all", "Any risk"],
                  ["high", "High"],
                  ["medium", "Med"],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setRisk(v)}
                  className={cn(
                    "h-8 px-2.5 rounded-lg text-xs border",
                    risk === v
                      ? "bg-surface text-fg border-accent"
                      : "bg-surface-2 text-muted border-border hover:text-fg"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {loading && ports.length === 0 ? (
            <div className="py-12 text-center text-muted">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-accent" />
              <p className="mt-2 text-sm">Scanning listening ports…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center">
              <Server className="w-10 h-10 text-muted mx-auto mb-2" />
              <p className="text-sm text-muted">No ports match your filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-1">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-muted text-left border-b border-border">
                    <th className="pb-2 pr-2 font-medium">Proto</th>
                    <th className="pb-2 pr-2 font-medium">Port</th>
                    <th className="pb-2 pr-2 font-medium">Service</th>
                    <th className="pb-2 pr-2 font-medium">Bind</th>
                    <th className="pb-2 pr-2 font-medium">Exposure</th>
                    <th className="pb-2 pr-2 font-medium">Risk</th>
                    <th className="pb-2 pr-2 font-medium">Process</th>
                    <th className="pb-2 pr-2 font-medium">Uptime</th>
                    <th className="pb-2 font-medium">Firewall</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((port) => {
                    const key = `${port.protocol}-${port.port}-${port.command}-${port.listenAddresses.join(",")}`;
                    const bindLabel = port.listenAddresses.includes("*")
                      ? `*:${port.port}`
                      : port.listenAddresses
                          .map((a) => `${a}:${port.port}`)
                          .join(", ");
                    const rowProto = port.protocol
                      .toLowerCase()
                      .startsWith("udp")
                      ? "udp"
                      : "tcp";
                    return (
                      <tr
                        key={key}
                        className="border-b border-border last:border-0 hover:bg-surface-2/80"
                      >
                        <td className="py-2.5 pr-2">
                          <span
                            className={cn(
                              "inline-flex px-1.5 py-0.5 rounded-md font-medium uppercase",
                              protocolBadge(port.protocol)
                            )}
                          >
                            {port.protocol}
                          </span>
                        </td>
                        <td className="py-2.5 pr-2">
                          <button
                            type="button"
                            className="font-mono font-semibold text-fg hover:text-accent inline-flex items-center gap-1"
                            title="Copy port"
                            onClick={() => copyText(port.port)}
                          >
                            {port.port}
                            <Copy className="w-3 h-3 opacity-40" />
                          </button>
                          {copied === port.port && (
                            <span className="ml-1 text-[10px] text-success">
                              copied
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-2 text-fg">
                          {port.serviceType || "Unknown"}
                        </td>
                        <td className="py-2.5 pr-2 max-w-[10rem]">
                          <button
                            type="button"
                            className="font-mono text-muted hover:text-fg truncate block text-left w-full"
                            title={bindLabel}
                            onClick={() => copyText(bindLabel)}
                          >
                            {bindLabel}
                          </button>
                        </td>
                        <td className="py-2.5 pr-2">
                          <Badge
                            tone={exposureTone(port.exposure)}
                            className="capitalize"
                          >
                            {port.exposure === "public" ? (
                              <Globe className="w-3 h-3" />
                            ) : port.exposure === "local" ? (
                              <Lock className="w-3 h-3" />
                            ) : null}
                            {port.exposure || "—"}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-2">
                          <Badge
                            tone={riskTone(port.risk)}
                            className="capitalize"
                            title={port.riskReason}
                          >
                            {port.risk || "low"}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-2">
                          {port.command ? (
                            <div>
                              <div className="text-fg font-medium truncate max-w-[8rem]">
                                {port.command}
                              </div>
                              <div className="text-muted font-mono">
                                PID {port.processId || "—"}
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="py-2.5 pr-2 text-muted whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {port.uptime || "—"}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title="Allow public"
                              className="p-1 rounded hover:bg-success-soft text-success"
                              disabled={busy}
                              onClick={() =>
                                openRule({
                                  port: port.port,
                                  protocol: rowProto,
                                  action: "allow",
                                })
                              }
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Block public"
                              className="p-1 rounded hover:bg-danger-soft text-danger"
                              disabled={busy}
                              onClick={() =>
                                openRule({
                                  port: port.port,
                                  protocol: rowProto,
                                  action: "deny",
                                })
                              }
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Remove firewall rule"
                              className="p-1 rounded hover:bg-surface-2 text-muted"
                              disabled={busy}
                              onClick={() =>
                                openRule({
                                  port: port.port,
                                  protocol: rowProto,
                                  action: "delete",
                                })
                              }
                            >
                              <ShieldOff className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-[11px] text-muted">
            Showing {filtered.length} of {ports.length} listening sockets
            {polling ? " · auto-refresh on" : ""}
          </p>
        </Card>
      </div>

      <FirewallRuleModal
        open={ruleOpen}
        initialPort={ruleSeed.port}
        initialProtocol={ruleSeed.protocol}
        initialAction={ruleSeed.action}
        busy={busy}
        onClose={() => setRuleOpen(false)}
        onSubmit={(p) => void applyRule(p)}
      />

      <SudoModal {...sudoModalProps} />
    </PageShell>
  );
}
