import { useCallback, useEffect, useState } from "react";
import {
  HardDrive,
  Loader2,
  MemoryStick,
  Pause,
  Play,
  RefreshCw,
  Layers,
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
import { formatBytes, usageTone } from "@/lib/format";
import type { MemoryInfo } from "@/types/system";

const HISTORY_LEN = 60;

type LiveMem = Pick<MemoryInfo, "ram" | "swap" | "topProcesses">;

export default function MemoryPage() {
  const { socket, action } = useSocket();
  const [info, setInfo] = useState<MemoryInfo | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [polling, setPolling] = useState(true);

  const applyData = useCallback((data: MemoryInfo | LiveMem) => {
    setInfo((prev) => ({
      details: prev?.details || {
        dirty: 0,
        writeback: 0,
        mapped: 0,
        slab: 0,
        commitLimit: 0,
        committedAS: 0,
      },
      ...prev,
      ...data,
      ram: data.ram,
      swap: data.swap,
      topProcesses: data.topProcesses,
    }));
    setHistory((h) => [...h, data.ram.usagePercent].slice(-HISTORY_LEN));
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    setError("");
    if (!socket.current) return;
    socket.current.once(
      "ssh:action:memory",
      (res: { success: boolean; data?: MemoryInfo; error?: string }) => {
        setLoading(false);
        if (res.success && res.data) applyData(res.data);
        else setError(res.error || "Failed to load memory info");
      }
    );
    action("ssh:action:memory");
  }, [socket, action, applyData]);

  const pollLive = useCallback(() => {
    if (!socket.current) return;
    socket.current.once(
      "ssh:action:memory:live",
      (res: { success: boolean; data?: LiveMem; error?: string }) => {
        if (res.success && res.data) applyData(res.data);
      }
    );
    action("ssh:action:memory:live");
  }, [socket, action, applyData]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!polling) return;
    const id = setInterval(pollLive, 2000);
    return () => clearInterval(id);
  }, [polling, pollLive]);

  const ram = info?.ram;
  const swap = info?.swap;
  const tone = usageTone(ram?.usagePercent || 0);

  if (loading && !info) {
    return (
      <PageShell>
        <div className="py-16 text-center text-muted">
          <Loader2 className="w-7 h-7 animate-spin mx-auto text-accent" />
          <p className="mt-3 text-sm">Loading memory information…</p>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        title="Memory"
        description="RAM, swap, and memory-hungry processes"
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
            <Button size="sm" onClick={refresh} disabled={loading}>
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
          <CardDescription>RAM used</CardDescription>
          <div
            className={`mt-1 text-2xl font-semibold ${
              tone === "success"
                ? "text-success"
                : tone === "warning"
                  ? "text-warning"
                  : "text-danger"
            }`}
          >
            {ram ? `${ram.usagePercent.toFixed(1)}%` : "—"}
          </div>
          <UsageBar value={ram?.usagePercent || 0} className="mt-3" showLabel={false} />
        </Card>
        <Card className="p-4">
          <CardDescription>Used / Total</CardDescription>
          <div className="mt-1 text-xl font-semibold text-fg">
            {formatBytes(ram?.used || 0)}
          </div>
          <p className="mt-2 text-xs text-muted">
            of {formatBytes(ram?.total || 0)}
          </p>
        </Card>
        <Card className="p-4">
          <CardDescription>Available</CardDescription>
          <div className="mt-1 text-xl font-semibold text-fg">
            {formatBytes(ram?.available || 0)}
          </div>
          <p className="mt-2 text-xs text-muted">
            Free {formatBytes(ram?.free || 0)}
          </p>
        </Card>
        <Card className="p-4">
          <CardDescription>Swap</CardDescription>
          <div className="mt-1 text-xl font-semibold text-fg">
            {swap && swap.total > 0
              ? `${swap.usagePercent.toFixed(1)}%`
              : "None"}
          </div>
          <p className="mt-2 text-xs text-muted">
            {swap && swap.total > 0
              ? `${formatBytes(swap.used)} / ${formatBytes(swap.total)}`
              : "No swap configured"}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <Card className="lg:col-span-2" padding={false}>
          <div className="px-4 py-3 border-b border-border flex items-center gap-2">
            <MemoryStick className="w-4 h-4 text-accent" />
            <CardTitle>RAM usage history</CardTitle>
          </div>
          <div className="p-4">
            <MetricChart values={history} />
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-4 h-4 text-accent" />
            <CardTitle>Breakdown</CardTitle>
          </div>
          <div className="space-y-3 text-sm">
            {[
              ["Used", ram?.used || 0, "bg-accent"],
              ["Cached + buffers", ram?.cached || 0, "bg-success"],
              ["Shared", ram?.shared || 0, "bg-warning"],
              ["Free", ram?.free || 0, "bg-muted"],
            ].map(([label, bytes, color]) => (
              <div key={String(label)}>
                <div className="flex justify-between mb-1">
                  <span className="text-muted flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${color}`} />
                    {label}
                  </span>
                  <span className="font-mono text-fg">
                    {formatBytes(Number(bytes))}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className={`h-full ${color} opacity-80`}
                    style={{
                      width: `${
                        ram?.total
                          ? Math.min(100, (Number(bytes) / ram.total) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <HardDrive className="w-4 h-4 text-accent" />
            <CardTitle>Kernel memory</CardTitle>
          </div>
          <dl className="space-y-2 text-sm">
            {[
              ["Buffers", ram?.buffers],
              ["Dirty", info?.details.dirty],
              ["Writeback", info?.details.writeback],
              ["Mapped", info?.details.mapped],
              ["Slab", info?.details.slab],
              ["Commit limit", info?.details.commitLimit],
              ["Committed AS", info?.details.committedAS],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="flex justify-between gap-3 py-1.5 border-b border-border last:border-0"
              >
                <dt className="text-muted">{label}</dt>
                <dd className="font-mono text-fg">
                  {formatBytes(Number(value) || 0)}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <HardDrive className="w-4 h-4 text-accent" />
            <CardTitle>Swap devices</CardTitle>
          </div>
          {swap?.devices?.length ? (
            <div className="space-y-2">
              {swap.devices.map((d) => (
                <div
                  key={d.device}
                  className="rounded-lg border border-border bg-surface-2 p-3 text-sm"
                >
                  <div className="flex justify-between gap-2">
                    <span className="font-mono text-fg truncate">{d.device}</span>
                    <Badge tone="neutral">{d.type}</Badge>
                  </div>
                  <UsageBar
                    value={d.size ? (d.used / d.size) * 100 : 0}
                    className="mt-2"
                  />
                  <p className="mt-1 text-xs text-muted">
                    {formatBytes(d.used)} / {formatBytes(d.size)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">No swap devices detected.</p>
          )}
        </Card>
      </div>

      <Card padding={false} className="overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <CardTitle>Top processes by memory</CardTitle>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-surface-2 text-muted text-xs">
              <tr>
                <th className="px-4 py-2 text-left font-medium">PID</th>
                <th className="px-4 py-2 text-left font-medium">User</th>
                <th className="px-4 py-2 text-left font-medium">Command</th>
                <th className="px-4 py-2 text-right font-medium">MEM</th>
                <th className="px-4 py-2 text-right font-medium">CPU</th>
              </tr>
            </thead>
            <tbody>
              {(info?.topProcesses || []).map((p) => (
                <tr key={p.pid} className="border-t border-border hover:bg-surface-2">
                  <td className="px-4 py-2 font-mono">{p.pid}</td>
                  <td className="px-4 py-2 text-muted">{p.user}</td>
                  <td className="px-4 py-2 truncate max-w-[14rem]">{p.command}</td>
                  <td className="px-4 py-2 text-right font-mono">{p.mem.toFixed(1)}%</td>
                  <td className="px-4 py-2 text-right font-mono text-muted">
                    {p.cpu.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </PageShell>
  );
}
