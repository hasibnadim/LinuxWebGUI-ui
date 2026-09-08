import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Boxes,
  Cable,
  CheckCircle2,
  Container,
  Cpu,
  Database,
  FolderOpen,
  GlobeLock,
  HardDrive,
  Info,
  Loader2,
  MemoryStick,
  Pause,
  Play,
  RefreshCw,
  Server,
  Shield,
  Sparkles,
} from "lucide-react";
import { useSocket } from "../hooks/useSocket";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  MetricChart,
  PageHeader,
  PageShell,
  UsageBar,
} from "../components/ui";
import { formatBytes, formatUptime, healthTone, usageTone } from "../lib/format";
import { cn } from "../lib/cn";
import type { CpuInfo, CpuLive, DiskInfo, MemoryInfo } from "../types/system";

const HISTORY = 40;

type Insight = {
  level: "critical" | "warning" | "ok" | "info";
  title: string;
  detail: string;
  to?: string;
};

const shortcuts = [
  { to: "/cpu", title: "Processor", description: "Specs & live load", icon: Cpu },
  { to: "/memory", title: "Memory", description: "RAM & swap", icon: MemoryStick },
  { to: "/disk", title: "Disk", description: "Capacity & SMART", icon: HardDrive },
  { to: "/file-manager", title: "Files", description: "Browse remote FS", icon: FolderOpen },
  { to: "/networks", title: "Networks", description: "Interfaces & DNS", icon: Cable },
  { to: "/ports", title: "Ports", description: "Firewall & listeners", icon: GlobeLock },
  { to: "/ssl-tls", title: "SSL / TLS", description: "Certificates", icon: Shield },
  { to: "/apps/webservers", title: "Nginx / Apache", description: "Sites & rules", icon: Server },
  { to: "/apps/runtime", title: "Runtime", description: "Node, PM2, PHP…", icon: Boxes },
  { to: "/apps/docker", title: "Docker", description: "Containers (view)", icon: Container },
  { to: "/apps/database", title: "Database", description: "Engines overview", icon: Database },
];

function readHostMeta() {
  try {
    const raw = sessionStorage.getItem("formData");
    if (!raw) return { host: "", username: "" };
    const p = JSON.parse(raw) as { host?: string; username?: string };
    return { host: p.host || "", username: p.username || "" };
  } catch {
    return { host: "", username: "" };
  }
}

function InsightIcon({ level }: { level: Insight["level"] }) {
  if (level === "critical" || level === "warning")
    return <AlertTriangle className="w-4 h-4" />;
  if (level === "ok") return <CheckCircle2 className="w-4 h-4" />;
  return <Info className="w-4 h-4" />;
}

export default function DashboardPage() {
  const { socket, action, status } = useSocket();
  const connected = status === "connected";
  const meta = useMemo(() => readHostMeta(), [status]);

  const [cpu, setCpu] = useState<CpuInfo | null>(null);
  const [live, setLive] = useState<CpuLive | null>(null);
  const [memory, setMemory] = useState<MemoryInfo | null>(null);
  const [disk, setDisk] = useState<DiskInfo | null>(null);
  const [cpuHistory, setCpuHistory] = useState<number[]>([]);
  const [memHistory, setMemHistory] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [polling, setPolling] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const loadAll = useCallback(() => {
    if (!socket.current || !connected) return;
    setLoading(true);
    setError("");

    let pending = 3;
    let failed = "";

    const done = () => {
      pending -= 1;
      if (pending <= 0) {
        setLoading(false);
        setUpdatedAt(new Date());
        if (failed) setError(failed);
      }
    };

    socket.current.once(
      "ssh:action:cpu",
      (res: { success: boolean; data?: CpuInfo; error?: string }) => {
        if (res.success && res.data) {
          setCpu(res.data);
          setLive(res.data.live);
          setCpuHistory((h) =>
            [...h, res.data!.live.utilization.total].slice(-HISTORY)
          );
        } else failed = res.error || "CPU load failed";
        done();
      }
    );
    socket.current.once(
      "ssh:action:memory",
      (res: { success: boolean; data?: MemoryInfo; error?: string }) => {
        if (res.success && res.data) {
          setMemory(res.data);
          setMemHistory((h) =>
            [...h, res.data!.ram.usagePercent].slice(-HISTORY)
          );
        } else failed = failed || res.error || "Memory load failed";
        done();
      }
    );
    socket.current.once(
      "ssh:action:disk",
      (res: { success: boolean; data?: DiskInfo; error?: string }) => {
        if (res.success && res.data) setDisk(res.data);
        else failed = failed || res.error || "Disk load failed";
        done();
      }
    );

    action("ssh:action:cpu");
    action("ssh:action:memory");
    action("ssh:action:disk");
  }, [socket, action, connected]);

  const pollLive = useCallback(() => {
    if (!socket.current || !connected) return;

    socket.current.once(
      "ssh:action:cpu:live",
      (res: { success: boolean; data?: CpuLive }) => {
        if (res.success && res.data) {
          setLive(res.data);
          setCpuHistory((h) =>
            [...h, res.data!.utilization.total].slice(-HISTORY)
          );
          setUpdatedAt(new Date());
        }
      }
    );
    socket.current.once(
      "ssh:action:memory:live",
      (res: {
        success: boolean;
        data?: {
          ram: MemoryInfo["ram"];
          swap: MemoryInfo["swap"];
          topProcesses?: MemoryInfo["topProcesses"];
        };
      }) => {
        if (res.success && res.data?.ram) {
          setMemory((prev) =>
            prev
              ? {
                  ...prev,
                  ram: res.data!.ram,
                  swap: res.data!.swap ?? prev.swap,
                  topProcesses: res.data!.topProcesses ?? prev.topProcesses,
                }
              : prev
          );
          setMemHistory((h) =>
            [...h, res.data!.ram.usagePercent].slice(-HISTORY)
          );
        }
      }
    );

    action("ssh:action:cpu:live");
    action("ssh:action:memory:live");
  }, [socket, action, connected]);

  useEffect(() => {
    if (connected) loadAll();
  }, [connected, loadAll]);

  useEffect(() => {
    if (!polling || !connected) return;
    const id = setInterval(pollLive, 2500);
    return () => clearInterval(id);
  }, [polling, connected, pollLive]);

  const cpuPct = live?.utilization.total ?? 0;
  const memPct = memory?.ram.usagePercent ?? 0;
  const diskPct = disk?.summary.rootUsagePercent ?? 0;
  const cores = cpu?.threads || cpu?.cores || 0;
  const load1 = live?.loadAverage.one ?? 0;
  const loadRatio = cores > 0 ? load1 / cores : 0;
  const swapPct = memory?.swap.usagePercent ?? 0;
  const swapTotal = memory?.swap.total ?? 0;
  const smartFailCount =
    disk?.smart?.filter((s) => s.passed === false).length ?? 0;
  const metricsReady = Boolean(connected && cpu && memory && disk && live);

  const insights = useMemo<Insight[]>(() => {
    const list: Insight[] = [];

    if (!connected) {
      list.push({
        level: "critical",
        title: "SSH offline",
        detail: "Connect to a server to unlock live insights.",
      });
      return list;
    }

    if (diskPct >= 90) {
      list.push({
        level: "critical",
        title: "Root disk critically full",
        detail: `Root filesystem is at ${diskPct.toFixed(0)}% — free space soon or services may fail.`,
        to: "/disk",
      });
    } else if (diskPct >= 80) {
      list.push({
        level: "warning",
        title: "Root disk running low",
        detail: `Root is ${diskPct.toFixed(0)}% used. Review large directories and logs.`,
        to: "/disk",
      });
    }

    if (memPct >= 90) {
      list.push({
        level: "critical",
        title: "Memory pressure",
        detail: `RAM at ${memPct.toFixed(0)}%. OOM kills are likely under load.`,
        to: "/memory",
      });
    } else if (memPct >= 75) {
      list.push({
        level: "warning",
        title: "Elevated memory use",
        detail: `RAM at ${memPct.toFixed(0)}%. Watch top consumers.`,
        to: "/memory",
      });
    }

    if (cpuPct >= 90) {
      list.push({
        level: "warning",
        title: "CPU saturated",
        detail: `Utilization ${cpuPct.toFixed(0)}%. Check top processes.`,
        to: "/cpu",
      });
    }

    if (loadRatio >= 2 && cores > 0) {
      list.push({
        level: "warning",
        title: "High load average",
        detail: `Load ${load1.toFixed(2)} on ${cores} threads (${loadRatio.toFixed(1)}× capacity).`,
        to: "/cpu",
      });
    }

    if (swapPct >= 50 && swapTotal > 0) {
      list.push({
        level: "warning",
        title: "Swap in heavy use",
        detail: `Swap ${swapPct.toFixed(0)}% — performance may degrade.`,
        to: "/memory",
      });
    }

    const smartFail = disk?.smart?.filter((s) => s.passed === false) ?? [];
    if (smartFail.length) {
      list.push({
        level: "critical",
        title: "SMART health failure",
        detail: `${smartFail.map((s) => s.device).join(", ")} reported failing health.`,
        to: "/disk",
      });
    }

    if (list.length === 0) {
      list.push({
        level: "ok",
        title: "System looks healthy",
        detail: "CPU, memory, and root disk are within normal ranges.",
      });
    }

    if (live?.uptimeSeconds) {
      list.push({
        level: "info",
        title: "Uptime",
        detail: `Server has been up for ${formatUptime(live.uptimeSeconds)}${
          live.processCount ? ` · ${live.processCount} processes` : ""
        }.`,
      });
    }

    return list;
  }, [
    connected,
    diskPct,
    memPct,
    cpuPct,
    load1,
    loadRatio,
    cores,
    swapPct,
    memory,
    disk,
    live,
  ]);

  const topCpu = live?.topProcesses?.slice(0, 5) ?? [];
  const topMem = memory?.topProcesses?.slice(0, 5) ?? [];
  const mounts = disk?.filesystems?.slice(0, 5) ?? [];

  const healthScore = useMemo(() => {
    if (!metricsReady) return null;

    let score = 100;
    if (diskPct >= 90) score -= 35;
    else if (diskPct >= 80) score -= 18;
    if (memPct >= 90) score -= 30;
    else if (memPct >= 75) score -= 15;
    if (cpuPct >= 90) score -= 20;
    else if (cpuPct >= 75) score -= 10;
    if (cores > 0) {
      if (loadRatio >= 2) score -= 15;
      else if (loadRatio >= 1.2) score -= 8;
    }
    if (swapTotal > 0) {
      if (swapPct >= 75) score -= 15;
      else if (swapPct >= 50) score -= 8;
    }
    if (smartFailCount > 0) {
      score -= Math.min(40, 20 + smartFailCount * 10);
    }
    return Math.max(0, Math.min(100, Math.round(score)));
  }, [
    metricsReady,
    diskPct,
    memPct,
    cpuPct,
    loadRatio,
    cores,
    swapPct,
    swapTotal,
    smartFailCount,
  ]);

  const scoreTone = healthScore == null ? "neutral" : healthTone(healthScore);

  return (
    <PageShell>
      <PageHeader
        title="Dashboard"
        description={
          meta.host
            ? `Live insights for ${meta.username ? `${meta.username}@` : ""}${meta.host}`
            : "Live server health, capacity, and workload insights"
        }
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={connected ? "success" : "danger"} dot>
              {connected ? "Live" : "Offline"}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              title={polling ? "Pause live updates" : "Resume live updates"}
              onClick={() => setPolling((p) => !p)}
              disabled={!connected}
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
              onClick={loadAll}
              disabled={!connected || loading}
            >
              <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
              Refresh
            </Button>
          </div>
        }
      />

      {error && (
        <div className="text-sm text-danger bg-danger-soft border border-danger/20 rounded-xl px-3 py-2">
          {error}
        </div>
      )}

      {loading && !cpu && !memory && !disk ? (
        <div className="py-16 text-center text-muted">
          <Loader2 className="w-7 h-7 animate-spin mx-auto text-accent" />
          <p className="mt-3 text-sm">Gathering server insights…</p>
        </div>
      ) : (
        <>
          {/* Health score + identity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <Card className="lg:col-span-1">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardDescription>Health score</CardDescription>
                  <CardTitle className="mt-1 text-3xl font-semibold tabular-nums">
                    {healthScore == null ? "—" : healthScore}
                  </CardTitle>
                  <p className="mt-1 text-xs text-muted">
                    Composite of CPU, memory, disk, load, swap & SMART
                  </p>
                </div>
                <div
                  className={cn(
                    "w-11 h-11 rounded-xl flex items-center justify-center",
                    scoreTone === "success" && "bg-success-soft text-success",
                    scoreTone === "warning" && "bg-warning-soft text-warning",
                    scoreTone === "danger" && "bg-danger-soft text-danger",
                    scoreTone === "neutral" && "bg-surface-2 text-muted"
                  )}
                >
                  <Sparkles className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <UsageBar value={healthScore ?? 0} />
              </div>
              {updatedAt && (
                <p className="mt-3 text-[11px] text-muted">
                  Updated {updatedAt.toLocaleTimeString()}
                  {!polling && " · paused"}
                </p>
              )}
            </Card>

            <Card className="lg:col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <Server className="w-4 h-4 text-accent" />
                <CardTitle className="text-sm">Server snapshot</CardTitle>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg bg-surface-2 border border-border px-3 py-2">
                  <div className="text-[11px] text-muted">CPU model</div>
                  <div className="mt-1 text-xs font-medium text-fg line-clamp-2">
                    {cpu?.model || "—"}
                  </div>
                </div>
                <div className="rounded-lg bg-surface-2 border border-border px-3 py-2">
                  <div className="text-[11px] text-muted">Threads / cores</div>
                  <div className="mt-1 text-sm font-semibold text-fg tabular-nums">
                    {cpu ? `${cpu.threads} / ${cpu.cores}` : "—"}
                  </div>
                </div>
                <div className="rounded-lg bg-surface-2 border border-border px-3 py-2">
                  <div className="text-[11px] text-muted">Load (1 / 5 / 15)</div>
                  <div className="mt-1 text-sm font-semibold text-fg tabular-nums font-mono">
                    {live
                      ? `${live.loadAverage.one.toFixed(2)} / ${live.loadAverage.five.toFixed(2)} / ${live.loadAverage.fifteen.toFixed(2)}`
                      : "—"}
                  </div>
                </div>
                <div className="rounded-lg bg-surface-2 border border-border px-3 py-2">
                  <div className="text-[11px] text-muted">Uptime</div>
                  <div className="mt-1 text-sm font-semibold text-fg">
                    {live ? formatUptime(live.uptimeSeconds) : "—"}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Resource cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Link to="/cpu" className="block group">
              <Card className="h-full transition-colors group-hover:border-accent/40">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                      <Cpu className="w-4 h-4" />
                    </div>
                    <div>
                      <CardDescription>CPU</CardDescription>
                      <CardTitle className="text-xl tabular-nums">
                        {cpuPct.toFixed(1)}%
                      </CardTitle>
                    </div>
                  </div>
                  <Badge tone={usageTone(cpuPct)}>{usageTone(cpuPct)}</Badge>
                </div>
                <div className="mt-3">
                  <UsageBar value={cpuPct} />
                </div>
                <div className="mt-3 h-[72px]">
                  <MetricChart values={cpuHistory} height={72} />
                </div>
                <p className="mt-2 text-[11px] text-muted">
                  user {live?.utilization.user.toFixed(0) ?? 0}% · sys{" "}
                  {live?.utilization.system.toFixed(0) ?? 0}% · iowait{" "}
                  {live?.utilization.iowait.toFixed(0) ?? 0}%
                </p>
              </Card>
            </Link>

            <Link to="/memory" className="block group">
              <Card className="h-full transition-colors group-hover:border-accent/40">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                      <MemoryStick className="w-4 h-4" />
                    </div>
                    <div>
                      <CardDescription>Memory</CardDescription>
                      <CardTitle className="text-xl tabular-nums">
                        {memPct.toFixed(1)}%
                      </CardTitle>
                    </div>
                  </div>
                  <Badge tone={usageTone(memPct)}>{usageTone(memPct)}</Badge>
                </div>
                <div className="mt-3">
                  <UsageBar value={memPct} />
                </div>
                <div className="mt-3 h-[72px]">
                  <MetricChart values={memHistory} height={72} />
                </div>
                <p className="mt-2 text-[11px] text-muted">
                  {memory
                    ? `${formatBytes(memory.ram.used)} / ${formatBytes(memory.ram.total)} · avail ${formatBytes(memory.ram.available)}`
                    : "—"}
                </p>
              </Card>
            </Link>

            <Link to="/disk" className="block group">
              <Card className="h-full transition-colors group-hover:border-accent/40">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                      <HardDrive className="w-4 h-4" />
                    </div>
                    <div>
                      <CardDescription>Root disk</CardDescription>
                      <CardTitle className="text-xl tabular-nums">
                        {diskPct.toFixed(1)}%
                      </CardTitle>
                    </div>
                  </div>
                  <Badge tone={usageTone(diskPct)}>{usageTone(diskPct)}</Badge>
                </div>
                <div className="mt-3">
                  <UsageBar value={diskPct} />
                </div>
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between text-xs text-muted">
                    <span>Used</span>
                    <span className="font-mono text-fg">
                      {disk ? formatBytes(disk.summary.rootUsed) : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-muted">
                    <span>Size</span>
                    <span className="font-mono text-fg">
                      {disk ? formatBytes(disk.summary.rootSize) : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-muted">
                    <span>Mounts</span>
                    <span className="font-mono text-fg">
                      {disk?.summary.mountCount ?? "—"}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          </div>

          {/* Insights + processes */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
            <Card className="xl:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <Activity className="w-4 h-4 text-accent" />
                <CardTitle className="text-sm">Insights</CardTitle>
              </div>
              <div className="space-y-2">
                {insights.map((item) => (
                  <div
                    key={item.title + item.detail}
                    className={cn(
                      "rounded-lg border px-3 py-2.5",
                      item.level === "critical" &&
                        "border-danger/30 bg-danger-soft/60",
                      item.level === "warning" &&
                        "border-warning/30 bg-warning-soft/60",
                      item.level === "ok" &&
                        "border-success/30 bg-success-soft/50",
                      item.level === "info" && "border-border bg-surface-2"
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={cn(
                          "mt-0.5",
                          item.level === "critical" && "text-danger",
                          item.level === "warning" && "text-warning",
                          item.level === "ok" && "text-success",
                          item.level === "info" && "text-muted"
                        )}
                      >
                        <InsightIcon level={item.level} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-fg">
                          {item.title}
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted leading-relaxed">
                          {item.detail}
                        </p>
                        {item.to && (
                          <Link
                            to={item.to}
                            className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-medium text-accent hover:underline"
                          >
                            Investigate <ArrowRight className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="xl:col-span-1 overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <CardTitle className="text-sm">Top CPU processes</CardTitle>
                <Link to="/cpu" className="text-[11px] text-accent hover:underline">
                  Details
                </Link>
              </div>
              <div className="overflow-x-auto -mx-1">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-muted text-left">
                      <th className="px-1 pb-2 font-medium">PID</th>
                      <th className="px-1 pb-2 font-medium">CPU</th>
                      <th className="px-1 pb-2 font-medium">Command</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topCpu.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-1 py-4 text-muted">
                          No process data
                        </td>
                      </tr>
                    )}
                    {topCpu.map((p) => (
                      <tr key={p.pid} className="border-t border-border">
                        <td className="px-1 py-1.5 font-mono text-muted">
                          {p.pid}
                        </td>
                        <td className="px-1 py-1.5 font-mono text-fg">
                          {p.cpu.toFixed(1)}%
                        </td>
                        <td className="px-1 py-1.5 text-fg truncate max-w-[10rem]">
                          {p.command}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="xl:col-span-1 overflow-hidden">
              <div className="flex items-center justify-between mb-3">
                <CardTitle className="text-sm">Top memory processes</CardTitle>
                <Link
                  to="/memory"
                  className="text-[11px] text-accent hover:underline"
                >
                  Details
                </Link>
              </div>
              <div className="overflow-x-auto -mx-1">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-muted text-left">
                      <th className="px-1 pb-2 font-medium">PID</th>
                      <th className="px-1 pb-2 font-medium">MEM</th>
                      <th className="px-1 pb-2 font-medium">Command</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topMem.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-1 py-4 text-muted">
                          No process data
                        </td>
                      </tr>
                    )}
                    {topMem.map((p) => (
                      <tr key={p.pid} className="border-t border-border">
                        <td className="px-1 py-1.5 font-mono text-muted">
                          {p.pid}
                        </td>
                        <td className="px-1 py-1.5 font-mono text-fg">
                          {p.mem.toFixed(1)}%
                        </td>
                        <td className="px-1 py-1.5 text-fg truncate max-w-[10rem]">
                          {p.command}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Filesystems */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-accent" />
                <CardTitle className="text-sm">Mounted filesystems</CardTitle>
              </div>
              <Link to="/disk" className="text-[11px] text-accent hover:underline">
                Full disk view
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-muted text-left border-b border-border">
                    <th className="pb-2 pr-3 font-medium">Mount</th>
                    <th className="pb-2 pr-3 font-medium">Type</th>
                    <th className="pb-2 pr-3 font-medium">Used</th>
                    <th className="pb-2 pr-3 font-medium">Size</th>
                    <th className="pb-2 font-medium w-40">Usage</th>
                  </tr>
                </thead>
                <tbody>
                  {mounts.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-muted text-center">
                        No filesystem data
                      </td>
                    </tr>
                  )}
                  {mounts.map((fs) => (
                    <tr key={fs.mount + fs.filesystem} className="border-b border-border last:border-0">
                      <td className="py-2.5 pr-3 font-mono text-fg">{fs.mount}</td>
                      <td className="py-2.5 pr-3 text-muted">{fs.fstype || "—"}</td>
                      <td className="py-2.5 pr-3 font-mono">
                        {formatBytes(fs.used)}
                      </td>
                      <td className="py-2.5 pr-3 font-mono">
                        {formatBytes(fs.size)}
                      </td>
                      <td className="py-2.5">
                        <UsageBar value={fs.usagePercent} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Quick access */}
          <div>
            <h2 className="text-sm font-semibold text-fg mb-3">Quick access</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
              {shortcuts.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "group rounded-xl border border-border bg-surface p-3 shadow-sm",
                      "hover:border-accent/40 hover:bg-surface-2 transition-colors"
                    )}
                  >
                    <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="mt-2 text-xs font-semibold text-fg">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-[10px] text-muted leading-snug">
                      {item.description}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}
    </PageShell>
  );
}
