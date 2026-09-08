import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Cpu,
  Gauge,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Server,
  Shield,
  Zap,
} from "lucide-react";
import { useSocket } from "@/hooks/useSocket";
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
} from "@/components/ui";
import { formatMhz, usageTone } from "@/lib/format";
import type { CpuInfo, CpuLive } from "@/types/system";

const HISTORY_LEN = 60;

export default function CpuPage() {
  const { socket, action } = useSocket();
  const [info, setInfo] = useState<CpuInfo | null>(null);
  const [live, setLive] = useState<CpuLive | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [polling, setPolling] = useState(true);
  const [showFlags, setShowFlags] = useState(false);
  const [showVulns, setShowVulns] = useState(false);

  const refreshStatic = useCallback(() => {
    setLoading(true);
    setError("");
    if (!socket.current) return;
    socket.current.once(
      "ssh:action:cpu",
      (res: { success: boolean; data?: CpuInfo; error?: string }) => {
        setLoading(false);
        if (res.success && res.data) {
          setInfo(res.data);
          setLive(res.data.live);
          setHistory((h) =>
            [...h, res.data!.live.utilization.total].slice(-HISTORY_LEN)
          );
        } else {
          setError(res.error || "Failed to load CPU info");
        }
      }
    );
    action("ssh:action:cpu");
  }, [socket, action]);

  const pollLive = useCallback(() => {
    if (!socket.current) return;
    socket.current.once(
      "ssh:action:cpu:live",
      (res: { success: boolean; data?: CpuLive; error?: string }) => {
        if (res.success && res.data) {
          setLive(res.data);
          setHistory((h) =>
            [...h, res.data!.utilization.total].slice(-HISTORY_LEN)
          );
        }
      }
    );
    action("ssh:action:cpu:live");
  }, [socket, action]);

  useEffect(() => {
    refreshStatic();
  }, [refreshStatic]);

  useEffect(() => {
    if (!polling) return;
    const id = setInterval(pollLive, 2000);
    return () => clearInterval(id);
  }, [polling, pollLive]);

  const util = live?.utilization.total ?? 0;
  const tone = usageTone(util);

  if (loading && !info) {
    return (
      <PageShell>
        <div className="py-16 text-center text-muted">
          <Loader2 className="w-7 h-7 animate-spin mx-auto text-accent" />
          <p className="mt-3 text-sm">Loading processor information…</p>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        title="Processor"
        description={info?.model || "CPU metrics and topology"}
        actions={
          <>
            <Badge tone={polling ? "success" : "neutral"} dot>
              {polling ? "Live" : "Paused"}
            </Badge>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPolling((v) => !v)}
            >
              {polling ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {polling ? "Pause" : "Resume"}
            </Button>
            <Button size="sm" onClick={refreshStatic} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </>
        }
      />

      {error && (
        <div className="text-sm text-danger bg-danger-soft rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <CardDescription>Utilization</CardDescription>
          <div className={`mt-1 text-2xl font-semibold text-${tone === "success" ? "success" : tone === "warning" ? "warning" : "danger"}`}>
            <span
              className={
                tone === "success"
                  ? "text-success"
                  : tone === "warning"
                    ? "text-warning"
                    : "text-danger"
              }
            >
              {util.toFixed(1)}%
            </span>
          </div>
          <UsageBar value={util} className="mt-3" showLabel={false} />
        </Card>
        <Card className="p-4">
          <CardDescription>Frequency</CardDescription>
          <div className="mt-1 text-2xl font-semibold text-fg">
            {formatMhz(live?.frequencyMHz || info?.maxMHz || 0)}
          </div>
          <p className="mt-2 text-xs text-muted">
            {info?.minMHz && info?.maxMHz
              ? `${formatMhz(info.minMHz)} – ${formatMhz(info.maxMHz)}`
              : "Current clock"}
          </p>
        </Card>
        <Card className="p-4">
          <CardDescription>Load average</CardDescription>
          <div className="mt-1 text-2xl font-semibold text-fg font-mono">
            {live?.loadAverage.one.toFixed(2) ?? "—"}
          </div>
          <p className="mt-2 text-xs text-muted font-mono">
            {live
              ? `${live.loadAverage.five.toFixed(2)} / ${live.loadAverage.fifteen.toFixed(2)}`
              : "1 / 5 / 15 min"}
          </p>
        </Card>
        <Card className="p-4">
          <CardDescription>Processes</CardDescription>
          <div className="mt-1 text-2xl font-semibold text-fg">
            {live?.processCount ?? "—"}
          </div>
          <p className="mt-2 text-xs text-muted">Uptime {live?.uptime || "—"}</p>
        </Card>
      </div>

      <Card padding={false} className="overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-accent" />
            <CardTitle>Utilization history</CardTitle>
          </div>
          <span className="text-xs text-muted">Last ~{HISTORY_LEN * 2}s</span>
        </div>
        <div className="p-4">
          <MetricChart values={history} />
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Cpu className="w-4 h-4 text-accent" />
            <CardTitle>Hardware</CardTitle>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Vendor", info?.vendor],
              ["Architecture", info?.architecture],
              ["Sockets", info?.sockets],
              ["Cores", info?.cores],
              ["Threads", info?.threads],
              ["Threads/core", info?.threadsPerCore],
              ["Family", info?.family],
              ["Stepping", info?.stepping],
              ["BogoMIPS", info?.bogomips],
              ["Virtualization", info?.virtualization || "—"],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-lg bg-surface-2 border border-border p-2.5">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-0.5 font-medium text-fg truncate" title={String(value)}>
                  {value ?? "—"}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-4 h-4 text-accent" />
            <CardTitle>Cache & topology</CardTitle>
          </div>
          <dl className="space-y-2 text-sm">
            {[
              ["L1d", info?.caches.l1d],
              ["L1i", info?.caches.l1i],
              ["L2", info?.caches.l2],
              ["L3", info?.caches.l3],
              ["NUMA nodes", info?.numa.nodes],
              ["Online CPUs", info?.onlineCpus],
              ["Op modes", info?.opModes],
              ["Address sizes", info?.addressSizes],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="flex items-center justify-between gap-3 py-1.5 border-b border-border last:border-0"
              >
                <dt className="text-muted">{label}</dt>
                <dd className="font-mono text-fg text-right truncate max-w-[60%]">
                  {value || "—"}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <Card padding={false} className="overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center gap-2">
          <Gauge className="w-4 h-4 text-accent" />
          <CardTitle>Top processes by CPU</CardTitle>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-surface-2 text-muted text-xs">
              <tr>
                <th className="px-4 py-2 text-left font-medium">PID</th>
                <th className="px-4 py-2 text-left font-medium">User</th>
                <th className="px-4 py-2 text-left font-medium">Command</th>
                <th className="px-4 py-2 text-right font-medium">CPU</th>
                <th className="px-4 py-2 text-right font-medium">MEM</th>
              </tr>
            </thead>
            <tbody>
              {(live?.topProcesses || []).map((p) => (
                <tr key={p.pid} className="border-t border-border hover:bg-surface-2">
                  <td className="px-4 py-2 font-mono">{p.pid}</td>
                  <td className="px-4 py-2 text-muted">{p.user}</td>
                  <td className="px-4 py-2 truncate max-w-[14rem]">{p.command}</td>
                  <td className="px-4 py-2 text-right font-mono">{p.cpu.toFixed(1)}%</td>
                  <td className="px-4 py-2 text-right font-mono text-muted">
                    {p.mem.toFixed(1)}%
                  </td>
                </tr>
              ))}
              {!live?.topProcesses?.length && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted">
                    No process data
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Card>
          <button
            type="button"
            className="w-full flex items-center justify-between"
            onClick={() => setShowFlags((v) => !v)}
          >
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-accent" />
              <CardTitle>CPU flags</CardTitle>
              <Badge tone="neutral">{info?.flags.length || 0}</Badge>
            </div>
            <span className="text-xs text-muted">{showFlags ? "Hide" : "Show"}</span>
          </button>
          {showFlags && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(info?.flags || []).map((f) => (
                <span
                  key={f}
                  className="px-2 py-0.5 rounded-md bg-surface-2 border border-border text-[11px] font-mono text-muted"
                >
                  {f}
                </span>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <button
            type="button"
            className="w-full flex items-center justify-between"
            onClick={() => setShowVulns((v) => !v)}
          >
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-accent" />
              <CardTitle>Vulnerabilities</CardTitle>
              <Badge tone="neutral">
                {Object.keys(info?.vulnerabilities || {}).length}
              </Badge>
            </div>
            <span className="text-xs text-muted">{showVulns ? "Hide" : "Show"}</span>
          </button>
          {showVulns && (
            <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
              {Object.entries(info?.vulnerabilities || {}).map(([k, v]) => (
                <div key={k} className="text-sm border-b border-border pb-2 last:border-0">
                  <div className="font-medium text-fg">{k}</div>
                  <div className="text-xs text-muted mt-0.5 leading-relaxed">{v}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </PageShell>
  );
}
