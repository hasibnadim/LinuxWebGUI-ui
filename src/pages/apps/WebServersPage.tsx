import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Play,
  Power,
  PowerOff,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  Shield,
  Square,
} from "lucide-react";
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

interface EngineInfo {
  engine: "nginx" | "apache";
  installed: boolean;
  binary?: string;
  version?: string;
  status?: string;
  enabled?: string;
  configPath?: string;
  processCount?: number;
  listeningPorts?: string[];
}

interface SiteRule {
  engine: "nginx" | "apache";
  fileName: string;
  fullPath: string;
  isEnabled: boolean;
  serverNames: string[];
  listenPorts: string[];
  rootPath?: string;
  sslEnabled: boolean;
  phpEnabled: boolean;
  proxyEnabled: boolean;
  sslCertificate?: string;
  proxyPass?: string;
  locationCount: number;
  rewriteRules: number;
  serverBlocks: number;
}

interface WebServersData {
  scannedAt: string;
  nginx: EngineInfo;
  apache: EngineInfo;
  apacheFlavor: string;
  apacheUnit: string;
  rules: SiteRule[];
  insights: string[];
}

type EngineFilter = "all" | "nginx" | "apache";
type EnabledFilter = "all" | "enabled" | "disabled";
type ServiceAction = "start" | "stop" | "restart" | "reload" | "configtest";

export default function WebServersPage() {
  const { emitOnce, runElevated, sudoModalProps } = useElevatedAction();
  const [data, setData] = useState<WebServersData | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [engine, setEngine] = useState<EngineFilter>("all");
  const [enabled, setEnabled] = useState<EnabledFilter>("all");
  const [configView, setConfigView] = useState<{ path: string; content: string } | null>(null);

  const run = runElevated;

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await emitOnce<WebServersData>("ssh:action:webservers");
    setLoading(false);
    if (res.success && res.data) setData(res.data);
    else setError(res.error || "Failed to load web servers");
  }, [emitOnce]);

  useEffect(() => {
    const t = setTimeout(() => void fetchAll(), 0);
    return () => clearTimeout(t);
  }, [fetchAll]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.rules || []).filter((r) => {
      if (engine !== "all" && r.engine !== engine) return false;
      if (enabled === "enabled" && !r.isEnabled) return false;
      if (enabled === "disabled" && r.isEnabled) return false;
      if (!q) return true;
      return [r.fileName, r.fullPath, ...r.serverNames, ...r.listenPorts, r.rootPath]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [data, search, engine, enabled]);

  const service = async (eng: "nginx" | "apache", svc: ServiceAction) => {
    setBusy(true);
    setError("");
    setNotice("");
    const res = await run<{ output?: string }>("ssh:action:webservers:service", {
      engine: eng,
      action: svc,
      ...(eng === "apache" ? { unit: data?.apacheUnit || "apache2" } : {}),
    });
    setBusy(false);
    if (res.success) {
      setNotice(`${eng} ${svc} OK`);
      await fetchAll();
    } else setError(res.error || `${svc} failed`);
  };

  const toggle = async (rule: SiteRule, enable: boolean) => {
    setBusy(true);
    setError("");
    setNotice("");
    const res = await run("ssh:action:webservers:toggle", {
      engine: rule.engine,
      fileName: rule.fileName,
      enable,
      flavor: data?.apacheFlavor,
      unit: data?.apacheUnit,
    });
    setBusy(false);
    if (res.success) {
      setNotice(`${enable ? "Enabled" : "Disabled"} ${rule.fileName}`);
      await fetchAll();
    } else setError(res.error || "Toggle failed");
  };

  const viewConfig = async (path: string) => {
    setBusy(true);
    const res = await emitOnce<{ content: string; filePath: string }>(
      "ssh:action:webservers:getconfig",
      { filePath: path }
    );
    setBusy(false);
    if (res.success && res.data) {
      setConfigView({ path: res.data.filePath, content: res.data.content });
    } else setError(res.error || "Failed to read config");
  };

  const EngineCard = ({ info, unit }: { info: EngineInfo; unit?: string }) => (
    <Card className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <CardTitle className="text-sm capitalize">{info.engine}</CardTitle>
          <CardDescription className="mt-0.5">
            {info.installed ? info.version || "Installed" : "Not installed"}
          </CardDescription>
        </div>
        <Badge tone={info.status === "active" ? "success" : info.installed ? "warning" : "neutral"}>
          {info.installed ? info.status || "unknown" : "missing"}
        </Badge>
      </div>
      {info.installed && (
        <>
          <div className="grid grid-cols-2 gap-2 text-xs text-muted">
            <div>Processes: {info.processCount ?? 0}</div>
            <div>Boot: {info.enabled || "—"}</div>
            <div className="col-span-2 font-mono truncate" title={info.configPath}>
              {info.configPath}
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["start", Play],
                ["stop", Square],
                ["restart", RotateCcw],
                ["reload", RefreshCw],
                ["configtest", CheckCircle2],
              ] as const
            ).map(([act, Icon]) => (
              <Button
                key={act}
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => void service(info.engine, act)}
              >
                <Icon className="w-3.5 h-3.5" />
                {act}
              </Button>
            ))}
          </div>
          {unit && <p className="text-[11px] text-muted">unit: {unit}</p>}
        </>
      )}
    </Card>
  );

  return (
    <PageShell>
      <PageHeader
        title="Nginx / Apache"
        description="Web server status and site rule management (enable / disable vhosts)."
        actions={
          <Button size="sm" onClick={() => void fetchAll()} disabled={loading || busy}>
            <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-success/30 bg-success-soft px-3 py-2 text-sm text-success">
          {notice}
        </div>
      )}

      {loading && !data && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
          <Loader2 className="w-4 h-4 animate-spin" />
          Scanning web servers…
        </div>
      )}

      {data && (
        <>
          <div className="grid md:grid-cols-2 gap-3">
            <EngineCard info={data.nginx} />
            <EngineCard info={data.apache} unit={data.apacheUnit} />
          </div>

          {data.insights.length > 0 && (
            <Card className="p-4">
              <CardTitle className="text-sm mb-2">Insights</CardTitle>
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

          <Card className="overflow-hidden">
            <div className="p-3 border-b border-border flex flex-col lg:flex-row gap-2 lg:items-center lg:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search sites, domains, ports…"
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-border bg-surface-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "nginx", "apache"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setEngine(v)}
                    className={cn(
                      "h-8 px-2.5 rounded-md border text-xs capitalize",
                      engine === v
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border text-muted"
                    )}
                  >
                    {v}
                  </button>
                ))}
                {(["all", "enabled", "disabled"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setEnabled(v)}
                    className={cn(
                      "h-8 px-2.5 rounded-md border text-xs capitalize",
                      enabled === v
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border text-muted"
                    )}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted">
                <Server className="w-8 h-8 mx-auto mb-2 opacity-50" />
                No site rules found
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-surface-2 text-xs text-muted uppercase">
                    <tr>
                      <th className="text-left font-medium px-3 py-2.5">Site</th>
                      <th className="text-left font-medium px-3 py-2.5">Engine</th>
                      <th className="text-left font-medium px-3 py-2.5">Domains</th>
                      <th className="text-left font-medium px-3 py-2.5">Flags</th>
                      <th className="text-left font-medium px-3 py-2.5">Status</th>
                      <th className="text-right font-medium px-3 py-2.5">Rules</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.map((rule) => (
                      <tr key={`${rule.engine}-${rule.fullPath}`} className="hover:bg-surface-2/60">
                        <td className="px-3 py-2.5">
                          <div className="font-medium">{rule.fileName}</div>
                          <div className="text-xs text-muted truncate max-w-[14rem]" title={rule.rootPath}>
                            {rule.rootPath || rule.listenPorts.join(", ") || "—"}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge tone="neutral">{rule.engine}</Badge>
                        </td>
                        <td className="px-3 py-2.5 text-xs">
                          {rule.serverNames.slice(0, 3).join(", ") || "—"}
                          {rule.serverNames.length > 3 ? ` +${rule.serverNames.length - 3}` : ""}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap gap-1">
                            {rule.sslEnabled && (
                              <Badge tone="success">
                                <Shield className="w-3 h-3" /> SSL
                              </Badge>
                            )}
                            {rule.phpEnabled && <Badge tone="accent">PHP</Badge>}
                            {rule.proxyEnabled && <Badge tone="warning">Proxy</Badge>}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge tone={rule.isEnabled ? "success" : "neutral"}>
                            {rule.isEnabled ? "enabled" : "disabled"}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={busy}
                              onClick={() => void viewConfig(rule.fullPath)}
                              title="View config"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                            {rule.isEnabled ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={busy}
                                onClick={() => void toggle(rule, false)}
                                title="Disable rule"
                              >
                                <PowerOff className="w-3.5 h-3.5" />
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={busy}
                                onClick={() => void toggle(rule, true)}
                                title="Enable rule"
                              >
                                <Power className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <p className="text-[11px] text-muted">
            Scanned {new Date(data.scannedAt).toLocaleString()} · {data.rules.length} rules
          </p>
        </>
      )}

      {configView && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-hidden bg-surface border border-border rounded-xl shadow-xl flex flex-col">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-accent shrink-0" />
                <span className="text-sm font-medium truncate">{configView.path}</span>
              </div>
              <button type="button" className="text-muted px-2" onClick={() => setConfigView(null)}>
                ×
              </button>
            </div>
            <pre className="p-4 text-xs font-mono overflow-auto flex-1 bg-surface-2 text-fg">
              {configView.content}
            </pre>
          </div>
        </div>
      )}

      <SudoModal {...sudoModalProps} />
    </PageShell>
  );
}
