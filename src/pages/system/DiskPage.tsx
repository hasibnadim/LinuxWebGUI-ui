import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Database,
  Disc,
  FolderTree,
  HardDrive,
  HeartPulse,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Search,
  Thermometer,
} from "lucide-react";
import { useSocket } from "@/hooks/useSocket";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  PageHeader,
  PageShell,
  UsageBar,
} from "@/components/ui";
import { formatBytes, usageTone } from "@/lib/format";
import type { DiskInfo, LargestDirsResult } from "@/types/system";

function formatRate(bytesPerSec: number): string {
  if (!bytesPerSec) return "0 B/s";
  return `${formatBytes(bytesPerSec)}/s`;
}

export default function DiskPage() {
  const { socket, action } = useSocket();
  const [data, setData] = useState<DiskInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [showSnaps, setShowSnaps] = useState(false);
  const [ioPolling, setIoPolling] = useState(true);

  const [duPath, setDuPath] = useState("/");
  const [duLoading, setDuLoading] = useState(false);
  const [duError, setDuError] = useState("");
  const [duResult, setDuResult] = useState<LargestDirsResult | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    setError("");
    if (!socket.current) return;
    socket.current.once(
      "ssh:action:disk",
      (res: { success: boolean; data?: DiskInfo; error?: string }) => {
        setLoading(false);
        if (res.success && res.data) setData(res.data);
        else setError(res.error || "Failed to load disk info");
      }
    );
    action("ssh:action:disk");
  }, [socket, action]);

  const pollIo = useCallback(() => {
    if (!socket.current) return;
    socket.current.once(
      "ssh:action:disk:io",
      (res: {
        success: boolean;
        data?: { ioRates: DiskInfo["ioRates"] };
        error?: string;
      }) => {
        if (res.success && res.data?.ioRates) {
          setData((prev) =>
            prev ? { ...prev, ioRates: res.data!.ioRates } : prev
          );
        }
      }
    );
    action("ssh:action:disk:io");
  }, [socket, action]);

  const scanLargest = useCallback(
    (path: string) => {
      setDuLoading(true);
      setDuError("");
      if (!socket.current) return;
      socket.current.once(
        "ssh:action:disk:largest",
        (res: {
          success: boolean;
          data?: LargestDirsResult;
          error?: string;
        }) => {
          setDuLoading(false);
          if (res.success && res.data) setDuResult(res.data);
          else setDuError(res.error || "Directory scan failed");
        }
      );
      action("ssh:action:disk:largest", { path, limit: 15 });
    },
    [socket, action]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!ioPolling) return;
    const id = setInterval(pollIo, 2500);
    return () => clearInterval(id);
  }, [ioPolling, pollIo]);

  const filesystems = useMemo(() => {
    let list = data?.filesystems || [];
    if (!showSnaps) {
      list = list.filter(
        (f) =>
          !f.mount.startsWith("/snap") && !f.filesystem.startsWith("/dev/loop")
      );
    }
    if (filter.trim()) {
      const q = filter.toLowerCase();
      list = list.filter(
        (f) =>
          f.mount.toLowerCase().includes(q) ||
          f.filesystem.toLowerCase().includes(q) ||
          f.fstype.toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => b.usagePercent - a.usagePercent);
  }, [data, filter, showSnaps]);

  const disks = useMemo(
    () => (data?.blockDevices || []).filter((d) => d.type === "disk"),
    [data]
  );

  const partitions = useMemo(
    () =>
      (data?.blockDevices || []).filter(
        (d) => d.type === "part" || d.type === "lvm"
      ),
    [data]
  );

  const hotspots = useMemo(() => {
    const list = data?.inodeHotspots || data?.inodes || [];
    return [...list]
      .filter((i) => showSnaps || !i.mount.startsWith("/snap"))
      .sort((a, b) => b.usagePercent - a.usagePercent)
      .slice(0, 8);
  }, [data, showSnaps]);

  const mountOptions = useMemo(() => {
    const mounts = (data?.filesystems || [])
      .map((f) => f.mount)
      .filter((m) => m.startsWith("/") && !m.startsWith("/snap"));
    return Array.from(new Set(["/", ...mounts]));
  }, [data]);

  if (loading && !data) {
    return (
      <PageShell>
        <div className="py-16 text-center text-muted">
          <Loader2 className="w-7 h-7 animate-spin mx-auto text-accent" />
          <p className="mt-3 text-sm">Loading disk information…</p>
        </div>
      </PageShell>
    );
  }

  const summary = data?.summary;
  const rootTone = usageTone(summary?.rootUsagePercent || 0);
  const totalIo =
    data?.ioRates?.reduce(
      (s, r) => s + r.readBytesPerSec + r.writeBytesPerSec,
      0
    ) || 0;

  return (
    <PageShell>
      <PageHeader
        title="Disk Space"
        description="SMART health, I/O rates, largest directories, and inode hotspots"
        actions={
          <>
            <Badge tone={ioPolling ? "success" : "neutral"} dot>
              {ioPolling ? "I/O live" : "I/O paused"}
            </Badge>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIoPolling((v) => !v)}
            >
              {ioPolling ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              {ioPolling ? "Pause I/O" : "Resume I/O"}
            </Button>
            <Button size="sm" onClick={refresh} disabled={loading}>
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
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
          <CardDescription>Root filesystem</CardDescription>
          <div
            className={`mt-1 text-2xl font-semibold ${
              rootTone === "success"
                ? "text-success"
                : rootTone === "warning"
                  ? "text-warning"
                  : "text-danger"
            }`}
          >
            {(summary?.rootUsagePercent || 0).toFixed(1)}%
          </div>
          <UsageBar
            value={summary?.rootUsagePercent || 0}
            className="mt-3"
            showLabel={false}
          />
        </Card>
        <Card className="p-4">
          <CardDescription>Root used</CardDescription>
          <div className="mt-1 text-xl font-semibold text-fg">
            {formatBytes(summary?.rootUsed || 0)}
          </div>
          <p className="mt-2 text-xs text-muted">
            of {formatBytes(summary?.rootSize || 0)}
          </p>
        </Card>
        <Card className="p-4">
          <CardDescription>Live I/O</CardDescription>
          <div className="mt-1 text-xl font-semibold text-fg">
            {formatRate(totalIo)}
          </div>
          <p className="mt-2 text-xs text-muted">Combined read + write</p>
        </Card>
        <Card className="p-4">
          <CardDescription>Physical disks</CardDescription>
          <div className="mt-1 text-2xl font-semibold text-fg">
            {summary?.diskCount ?? 0}
          </div>
          <p className="mt-2 text-xs text-muted">
            {formatBytes(summary?.totalCapacity || 0)} capacity
          </p>
        </Card>
      </div>

      {/* SMART */}
      <Card padding={false} className="overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-accent" />
            <CardTitle>SMART health</CardTitle>
          </div>
          {!summary?.smartAvailable && (
            <span className="text-xs text-muted">
              Install <code className="font-mono">smartmontools</code> on the
              host for SMART data
            </span>
          )}
        </div>
        {data?.smart && data.smart.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 p-4">
            {data.smart.map((s) => (
              <div
                key={s.device}
                className="rounded-xl border border-border bg-surface-2 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-sm text-fg truncate">
                      {s.device}
                    </div>
                    <div className="text-xs text-muted truncate mt-0.5">
                      {s.model || "Unknown model"}
                    </div>
                  </div>
                  <Badge
                    tone={
                      s.passed === true
                        ? "success"
                        : s.passed === false
                          ? "danger"
                          : "neutral"
                    }
                    dot
                  >
                    {s.passed === true
                      ? "PASSED"
                      : s.passed === false
                        ? "FAILED"
                        : s.health}
                  </Badge>
                </div>
                {s.available ? (
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg bg-surface border border-border p-2">
                      <div className="text-muted flex items-center gap-1">
                        <Thermometer className="w-3 h-3" /> Temp
                      </div>
                      <div className="font-semibold text-fg mt-0.5">
                        {s.temperature != null ? `${s.temperature}°C` : "—"}
                      </div>
                    </div>
                    <div className="rounded-lg bg-surface border border-border p-2">
                      <div className="text-muted">Power-on</div>
                      <div className="font-semibold text-fg mt-0.5">
                        {s.powerOnHours != null
                          ? `${s.powerOnHours.toLocaleString()}h`
                          : "—"}
                      </div>
                    </div>
                    <div className="rounded-lg bg-surface border border-border p-2">
                      <div className="text-muted">Realloc</div>
                      <div
                        className={`font-semibold mt-0.5 ${
                          (s.reallocatedSectors || 0) > 0
                            ? "text-warning"
                            : "text-fg"
                        }`}
                      >
                        {s.reallocatedSectors ?? "—"}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-muted flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    {s.message || "SMART unavailable"}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="p-4 text-sm text-muted">
            No SMART devices reported.
            {summary?.smartAvailable
              ? " Try refreshing as root, or check disk permissions."
              : " smartctl is not installed on the remote host."}
          </p>
        )}
      </Card>

      {/* I/O rates */}
      <Card padding={false} className="overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center gap-2">
          <Activity className="w-4 h-4 text-accent" />
          <CardTitle>I/O rates</CardTitle>
          <span className="text-xs text-muted ml-auto">
            From /proc/diskstats · updates ~2.5s
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-surface-2 text-muted text-xs">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Device</th>
                <th className="px-4 py-2 text-right font-medium">Read</th>
                <th className="px-4 py-2 text-right font-medium">Write</th>
                <th className="px-4 py-2 text-right font-medium">r/s</th>
                <th className="px-4 py-2 text-right font-medium">w/s</th>
                <th className="px-4 py-2 text-left font-medium min-w-[7rem]">
                  Util
                </th>
              </tr>
            </thead>
            <tbody>
              {(data?.ioRates || []).map((r) => (
                <tr
                  key={r.device}
                  className="border-t border-border hover:bg-surface-2"
                >
                  <td className="px-4 py-2 font-mono">{r.device}</td>
                  <td className="px-4 py-2 text-right font-mono text-success">
                    {formatRate(r.readBytesPerSec)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-accent">
                    {formatRate(r.writeBytesPerSec)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-muted">
                    {r.readOpsPerSec}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-muted">
                    {r.writeOpsPerSec}
                  </td>
                  <td className="px-4 py-2">
                    <UsageBar value={r.utilPercent} />
                  </td>
                </tr>
              ))}
              {!data?.ioRates?.length && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    No I/O samples yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Inode hotspots + Largest dirs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Card padding={false} className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-warning" />
            <CardTitle>Inode hotspots</CardTitle>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-surface-2 text-muted text-xs">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Mount</th>
                  <th className="px-4 py-2 text-right font-medium">Free</th>
                  <th className="px-4 py-2 text-left font-medium">Usage</th>
                </tr>
              </thead>
              <tbody>
                {hotspots.map((i) => (
                  <tr
                    key={`${i.filesystem}-${i.mount}`}
                    className={`border-t border-border ${
                      i.usagePercent >= 85 ? "bg-danger-soft/40" : ""
                    }`}
                  >
                    <td className="px-4 py-2">
                      <div className="font-medium text-fg truncate max-w-[12rem]">
                        {i.mount}
                      </div>
                      <div className="text-[11px] text-muted font-mono truncate max-w-[12rem]">
                        {i.used.toLocaleString()} / {i.inodes.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-4 py-2 text-right font-mono text-muted">
                      {i.free.toLocaleString()}
                    </td>
                    <td className="px-4 py-2 min-w-[7rem]">
                      <UsageBar value={i.usagePercent} />
                    </td>
                  </tr>
                ))}
                {!hotspots.length && (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-muted">
                      No inode data
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card padding={false} className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
            <div className="flex items-center gap-2">
              <FolderTree className="w-4 h-4 text-accent" />
              <CardTitle>Largest directories</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={duPath}
                onChange={(e) => setDuPath(e.target.value)}
                className="h-8 rounded-md border border-border bg-surface text-sm text-fg px-2 max-w-[10rem]"
              >
                {mountOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                onClick={() => scanLargest(duPath)}
                disabled={duLoading}
              >
                {duLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
                Scan
              </Button>
            </div>
          </div>
          {duError && (
            <div className="mx-4 mt-3 text-xs text-danger bg-danger-soft rounded-md px-2 py-1.5">
              {duError}
            </div>
          )}
          <div className="overflow-x-auto max-h-80">
            {duResult?.entries?.length ? (
              <table className="min-w-full text-sm">
                <thead className="bg-surface-2 text-muted text-xs sticky top-0">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium">Path</th>
                    <th className="px-4 py-2 text-right font-medium">Size</th>
                    <th className="px-4 py-2 text-left font-medium w-28">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const max = Math.max(
                      ...duResult.entries.map((e) => e.size),
                      1
                    );
                    return duResult.entries.map((e) => (
                      <tr
                        key={e.path}
                        className="border-t border-border hover:bg-surface-2 cursor-pointer"
                        onClick={() => {
                          setDuPath(e.path);
                          scanLargest(e.path);
                        }}
                        title="Scan this directory"
                      >
                        <td className="px-4 py-2 font-mono text-xs truncate max-w-[14rem]">
                          {e.path}
                        </td>
                        <td className="px-4 py-2 text-right font-mono">
                          {formatBytes(e.size)}
                        </td>
                        <td className="px-4 py-2">
                          <UsageBar
                            value={(e.size / max) * 100}
                            showLabel={false}
                          />
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            ) : (
              <p className="p-4 text-sm text-muted">
                Choose a mount and click Scan to find the largest immediate
                subdirectories (depth 1, up to ~25s).
              </p>
            )}
          </div>
        </Card>
      </div>

      {disks.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {disks.map((d) => (
            <Card key={d.name} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <Disc className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="truncate">/dev/{d.name}</CardTitle>
                    <CardDescription className="truncate">
                      {d.model || (d.rotational ? "HDD" : "SSD/NVMe")}
                    </CardDescription>
                  </div>
                </div>
                <Badge tone="neutral">{d.rotational ? "HDD" : "SSD"}</Badge>
              </div>
              <p className="mt-3 text-lg font-semibold text-fg">
                {formatBytes(d.size)}
              </p>
            </Card>
          ))}
        </div>
      )}

      <Card padding={false} className="overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-accent" />
            <CardTitle>Filesystems</CardTitle>
            <Badge tone="neutral">{filesystems.length}</Badge>
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-muted">
              <input
                type="checkbox"
                checked={showSnaps}
                onChange={(e) => setShowSnaps(e.target.checked)}
                className="rounded border-border"
              />
              Show snap/loop
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter mounts…"
                className="h-8 pl-7 pr-2 rounded-md border border-border bg-surface text-sm text-fg w-44"
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-surface-2 text-muted text-xs">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Mount</th>
                <th className="px-4 py-2 text-left font-medium">Device</th>
                <th className="px-4 py-2 text-left font-medium">Type</th>
                <th className="px-4 py-2 text-right font-medium">Size</th>
                <th className="px-4 py-2 text-right font-medium">Used</th>
                <th className="px-4 py-2 text-right font-medium">Avail</th>
                <th className="px-4 py-2 text-left font-medium min-w-[8rem]">
                  Usage
                </th>
              </tr>
            </thead>
            <tbody>
              {filesystems.map((f) => (
                <tr
                  key={`${f.filesystem}-${f.mount}`}
                  className="border-t border-border hover:bg-surface-2"
                >
                  <td className="px-4 py-2 font-medium text-fg">{f.mount}</td>
                  <td className="px-4 py-2 font-mono text-xs text-muted truncate max-w-[10rem]">
                    {f.filesystem}
                  </td>
                  <td className="px-4 py-2">
                    <Badge tone="neutral">{f.fstype || "—"}</Badge>
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatBytes(f.size)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatBytes(f.used)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-muted">
                    {formatBytes(f.available)}
                  </td>
                  <td className="px-4 py-2">
                    <UsageBar value={f.usagePercent} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Card padding={false} className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2">
            <Database className="w-4 h-4 text-accent" />
            <CardTitle>Partitions & volumes</CardTitle>
          </div>
          <div className="overflow-x-auto max-h-80">
            <table className="min-w-full text-sm">
              <thead className="bg-surface-2 text-muted text-xs sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Name</th>
                  <th className="px-4 py-2 text-left font-medium">Type</th>
                  <th className="px-4 py-2 text-right font-medium">Size</th>
                  <th className="px-4 py-2 text-left font-medium">Mount</th>
                </tr>
              </thead>
              <tbody>
                {partitions.map((p) => (
                  <tr key={p.name} className="border-t border-border">
                    <td className="px-4 py-2 font-mono">{p.name}</td>
                    <td className="px-4 py-2">
                      <Badge tone="neutral">{p.type}</Badge>
                    </td>
                    <td className="px-4 py-2 text-right font-mono">
                      {formatBytes(p.size)}
                    </td>
                    <td className="px-4 py-2 text-muted truncate max-w-[8rem]">
                      {p.mount || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card padding={false} className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2">
            <Database className="w-4 h-4 text-accent" />
            <CardTitle>All inode usage</CardTitle>
          </div>
          <div className="overflow-x-auto max-h-80">
            <table className="min-w-full text-sm">
              <thead className="bg-surface-2 text-muted text-xs sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">Mount</th>
                  <th className="px-4 py-2 text-right font-medium">Used</th>
                  <th className="px-4 py-2 text-left font-medium">Usage</th>
                </tr>
              </thead>
              <tbody>
                {(data?.inodes || [])
                  .filter((i) => showSnaps || !i.mount.startsWith("/snap"))
                  .slice(0, 40)
                  .map((i) => (
                    <tr
                      key={`${i.filesystem}-${i.mount}-all`}
                      className="border-t border-border"
                    >
                      <td className="px-4 py-2 truncate max-w-[10rem]">
                        {i.mount}
                      </td>
                      <td className="px-4 py-2 text-right font-mono text-muted">
                        {i.used.toLocaleString()} / {i.inodes.toLocaleString()}
                      </td>
                      <td className="px-4 py-2 min-w-[7rem]">
                        <UsageBar value={i.usagePercent} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
