import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Boxes,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { useSocket } from "../../hooks/useSocket";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  PageHeader,
  PageShell,
} from "../../components/ui";
import { cn } from "../../lib/cn";
import { formatBytes } from "../../lib/format";

interface RuntimeProbe {
  id: string;
  label: string;
  installed: boolean;
  version?: string;
  path?: string;
  details?: string;
}

interface RuntimeProcess {
  pid: string;
  user: string;
  cpu: number;
  mem: number;
  command: string;
  runtime: string;
}

interface Pm2Process {
  name: string;
  pmId: number;
  status: string;
  cpu: number;
  mem: number;
  restarts: number;
  pid?: number;
}

interface RuntimeData {
  scannedAt: string;
  runtimes: RuntimeProbe[];
  processes: RuntimeProcess[];
  pm2: { installed: boolean; processes: Pm2Process[] };
  summary: { installedCount: number; processCount: number; pm2Count: number };
  insights: string[];
}

export default function RuntimePage() {
  const { socket, action } = useSocket();
  const [data, setData] = useState<RuntimeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [runtimeFilter, setRuntimeFilter] = useState("all");

  const fetchAll = useCallback(() => {
    setLoading(true);
    setError("");
    if (!socket.current) {
      setLoading(false);
      setError("Socket not connected");
      return;
    }
    const timer = setTimeout(() => {
      setLoading(false);
      setError("Request timed out");
    }, 60000);
    socket.current.once(
      "ssh:action:runtime",
      (res: { success?: boolean; data?: RuntimeData; error?: string }) => {
        clearTimeout(timer);
        setLoading(false);
        if (res.success && res.data) setData(res.data);
        else setError(res.error || "Failed to scan runtimes");
      }
    );
    action("ssh:action:runtime");
  }, [socket, action]);

  useEffect(() => {
    const t = setTimeout(fetchAll, 0);
    return () => clearTimeout(t);
  }, [fetchAll]);

  const filteredProcs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.processes || []).filter((p) => {
      if (runtimeFilter !== "all" && p.runtime !== runtimeFilter) return false;
      if (!q) return true;
      return `${p.command} ${p.user} ${p.pid} ${p.runtime}`.toLowerCase().includes(q);
    });
  }, [data, search, runtimeFilter]);

  const runtimeTypes = useMemo(() => {
    const set = new Set((data?.processes || []).map((p) => p.runtime));
    return ["all", ...[...set].sort()];
  }, [data]);

  return (
    <PageShell>
      <PageHeader
        title="Runtime"
        description="Detect installed runtimes (Node, PM2, .NET, PHP, Go, …) and matching processes."
        actions={
          <Button size="sm" onClick={fetchAll} disabled={loading}>
            <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
            Scan
          </Button>
        }
      />

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </div>
      )}

      {loading && !data && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
          <Loader2 className="w-4 h-4 animate-spin" />
          Scanning runtimes…
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Installed", value: data.summary.installedCount },
              { label: "Processes", value: data.summary.processCount },
              { label: "PM2 apps", value: data.summary.pm2Count },
              {
                label: "Scanned",
                value: new Date(data.scannedAt).toLocaleTimeString(),
              },
            ].map((m) => (
              <Card key={m.label} className="p-3">
                <CardDescription>{m.label}</CardDescription>
                <CardTitle className="text-xl tabular-nums mt-1">{m.value}</CardTitle>
              </Card>
            ))}
          </div>

          {data.insights.length > 0 && (
            <Card className="p-4">
              <CardTitle className="text-sm mb-2 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" /> Insights
              </CardTitle>
              <ul className="space-y-1.5">
                {data.insights.map((line) => (
                  <li key={line} className="text-sm flex gap-2">
                    <span className="mt-1.5 w-1 h-1 rounded-full bg-accent shrink-0" />
                    {line}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {data.runtimes.map((r) => (
              <Card key={r.id} className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="text-sm">{r.label}</CardTitle>
                    <CardDescription className="truncate mt-0.5">
                      {r.installed ? r.version || r.path || "Installed" : "Not found"}
                    </CardDescription>
                  </div>
                  <Badge tone={r.installed ? "success" : "neutral"}>
                    {r.installed ? "yes" : "no"}
                  </Badge>
                </div>
                {r.details && (
                  <p className="text-[11px] text-muted mt-2 truncate">{r.details}</p>
                )}
              </Card>
            ))}
          </div>

          {data.pm2.installed && (
            <Card className="overflow-hidden">
              <div className="px-3 py-2.5 border-b border-border flex items-center gap-2">
                <Boxes className="w-4 h-4 text-accent" />
                <CardTitle className="text-sm">PM2 processes</CardTitle>
                <Badge tone="neutral">{data.pm2.processes.length}</Badge>
              </div>
              {data.pm2.processes.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted">No PM2 apps</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-surface-2 text-xs text-muted uppercase">
                      <tr>
                        <th className="text-left font-medium px-3 py-2">Name</th>
                        <th className="text-left font-medium px-3 py-2">Status</th>
                        <th className="text-left font-medium px-3 py-2">CPU</th>
                        <th className="text-left font-medium px-3 py-2">Mem</th>
                        <th className="text-left font-medium px-3 py-2">Restarts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.pm2.processes.map((p) => (
                        <tr key={`${p.pmId}-${p.name}`}>
                          <td className="px-3 py-2 font-medium">
                            {p.name}
                            <span className="text-xs text-muted ml-1">#{p.pmId}</span>
                          </td>
                          <td className="px-3 py-2">
                            <Badge tone={p.status === "online" ? "success" : "warning"}>
                              {p.status}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 tabular-nums">{p.cpu}%</td>
                          <td className="px-3 py-2 tabular-nums">{formatBytes(p.mem)}</td>
                          <td className="px-3 py-2 tabular-nums">{p.restarts}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          <Card className="overflow-hidden">
            <div className="p-3 border-b border-border flex flex-col lg:flex-row gap-2 lg:items-center lg:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search processes…"
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-border bg-surface-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
              </div>
              <select
                value={runtimeFilter}
                onChange={(e) => setRuntimeFilter(e.target.value)}
                className="h-8 px-2 rounded-md border border-border bg-surface-2 text-xs"
              >
                {runtimeTypes.map((t) => (
                  <option key={t} value={t}>
                    {t === "all" ? "All runtimes" : t}
                  </option>
                ))}
              </select>
            </div>
            {filteredProcs.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted">No matching processes</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-surface-2 text-xs text-muted uppercase">
                    <tr>
                      <th className="text-left font-medium px-3 py-2">PID</th>
                      <th className="text-left font-medium px-3 py-2">Runtime</th>
                      <th className="text-left font-medium px-3 py-2">User</th>
                      <th className="text-left font-medium px-3 py-2">CPU</th>
                      <th className="text-left font-medium px-3 py-2">Mem</th>
                      <th className="text-left font-medium px-3 py-2">Command</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredProcs.map((p) => (
                      <tr key={`${p.pid}-${p.command.slice(0, 20)}`}>
                        <td className="px-3 py-2 font-mono text-xs">{p.pid}</td>
                        <td className="px-3 py-2">
                          <Badge tone="accent">{p.runtime}</Badge>
                        </td>
                        <td className="px-3 py-2 text-muted">{p.user}</td>
                        <td className="px-3 py-2 tabular-nums">{p.cpu}%</td>
                        <td className="px-3 py-2 tabular-nums">{p.mem}%</td>
                        <td className="px-3 py-2 font-mono text-xs truncate max-w-md" title={p.command}>
                          {p.command}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </PageShell>
  );
}
