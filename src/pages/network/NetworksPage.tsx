import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Cable,
  Copy,
  Globe,
  Loader2,
  Network,
  Radio,
  RefreshCw,
  Router,
  Search,
  Server,
  User,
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

interface NetAddress {
  family: string;
  address: string;
  prefix: number;
  scope?: string;
}

interface NetInterface {
  name: string;
  index?: number;
  state: string;
  mtu?: number;
  mac?: string;
  flags: string[];
  addresses: NetAddress[];
  rxBytes: number;
  txBytes: number;
  rxPackets: number;
  txPackets: number;
  rxErrors: number;
  txErrors: number;
  rxDropped: number;
  txDropped: number;
  speedMbps?: number | null;
  duplex?: string;
  carrier?: boolean;
  kind?: string;
  master?: string;
  isLoopback: boolean;
  isUp: boolean;
}

interface NetRoute {
  destination: string;
  gateway?: string;
  device?: string;
  protocol?: string;
  scope?: string;
  metric?: number;
  family: "inet" | "inet6";
  isDefault: boolean;
}

interface NetworkProperties {
  scannedAt: string;
  identity: {
    hostname: string;
    fqdn: string;
    hosts: string[];
    machineId?: string;
    kernel?: string;
    publicIpv4?: string;
    publicIpv6?: string;
    primaryIpv4?: string[];
    primaryIpv6?: string[];
  };
  interfaces: NetInterface[];
  routes: NetRoute[];
  dns: {
    nameservers: string[];
    search: string[];
    options: string[];
    resolvConf: string;
    systemdResolved?: string;
  };
  user: {
    username: string;
    uid?: string;
    groups: string[];
    sshClientIp?: string;
    sshClientPort?: string;
    sshServerPort?: string;
    tty?: string;
    sessions: Array<{
      user: string;
      line: string;
      host: string;
      since?: string;
    }>;
  };
  summary: {
    interfaceCount: number;
    upCount: number;
    ipv4Count: number;
    ipv6Count: number;
    defaultGateway?: string;
    defaultDevice?: string;
  };
  insights: string[];
}

type IfaceFilter = "all" | "up" | "down" | "loopback";

function stateTone(iface: NetInterface): "success" | "danger" | "warning" | "neutral" {
  if (iface.isLoopback) return "neutral";
  if (iface.isUp) return "success";
  if (iface.state === "UNKNOWN") return "warning";
  return "danger";
}

function copyValue(value: string) {
  void navigator.clipboard.writeText(value);
}

function Kv({
  label,
  value,
  mono,
  copy,
}: {
  label: string;
  value?: string | number | null;
  mono?: boolean;
  copy?: boolean;
}) {
  if (value === undefined || value === null || value === "") return null;
  const text = String(value);
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2 mb-0.5">
        <span className="text-[11px] uppercase tracking-wide text-muted">{label}</span>
        {copy && (
          <button
            type="button"
            className="text-muted hover:text-accent"
            onClick={() => copyValue(text)}
            title="Copy"
          >
            <Copy className="w-3 h-3" />
          </button>
        )}
      </div>
      <div className={cn("text-sm text-fg break-all", mono && "font-mono text-xs")}>{text}</div>
    </div>
  );
}

export default function NetworksPage() {
  const { socket, action } = useSocket();
  const [data, setData] = useState<NetworkProperties | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [ifaceFilter, setIfaceFilter] = useState<IfaceFilter>("all");
  const [selected, setSelected] = useState<NetInterface | null>(null);
  const [showResolved, setShowResolved] = useState(false);

  const fetchProps = useCallback(() => {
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
    }, 20000);
    socket.current.once(
      "network:action:properties",
      (res: { success?: boolean; data?: NetworkProperties; error?: string }) => {
        clearTimeout(timer);
        setLoading(false);
        if (res.success && res.data) {
          setData(res.data);
          setSelected((prev) => {
            if (!prev) return null;
            return res.data!.interfaces.find((i) => i.name === prev.name) || null;
          });
        } else {
          setError(res.error || "Failed to load network properties");
        }
      }
    );
    action("network:action:properties");
  }, [socket, action]);

  useEffect(() => {
    const t = setTimeout(() => fetchProps(), 0);
    return () => clearTimeout(t);
  }, [fetchProps]);

  const filteredIfaces = useMemo(() => {
    const list = data?.interfaces || [];
    const q = search.trim().toLowerCase();
    return list.filter((iface) => {
      if (ifaceFilter === "up" && (!iface.isUp || iface.isLoopback)) return false;
      if (ifaceFilter === "down" && (iface.isUp || iface.isLoopback)) return false;
      if (ifaceFilter === "loopback" && !iface.isLoopback) return false;
      if (!q) return true;
      const hay = [
        iface.name,
        iface.mac,
        iface.kind,
        iface.master,
        ...iface.addresses.map((a) => a.address),
        ...iface.flags,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [data, search, ifaceFilter]);

  const defaultRoutes = useMemo(
    () => (data?.routes || []).filter((r) => r.isDefault),
    [data]
  );
  const otherRoutes = useMemo(
    () => (data?.routes || []).filter((r) => !r.isDefault).slice(0, 80),
    [data]
  );

  return (
    <PageShell>
      <PageHeader
        title="Networks"
        description="Server identity, interfaces, routes, DNS, and the current SSH user session."
        actions={
          <Button size="sm" onClick={fetchProps} disabled={loading}>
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

      {loading && !data && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
          <Loader2 className="w-4 h-4 animate-spin" />
          Collecting network properties…
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            {[
              { label: "Interfaces", value: data.summary.interfaceCount, icon: Cable },
              { label: "Up (excl. lo)", value: data.summary.upCount, icon: Radio },
              { label: "IPv4 addrs", value: data.summary.ipv4Count, icon: Globe },
              { label: "IPv6 addrs", value: data.summary.ipv6Count, icon: Network },
              {
                label: "Gateway",
                value: data.summary.defaultGateway || "—",
                icon: Router,
              },
              {
                label: "Public IPv4",
                value: data.identity.publicIpv4 || "—",
                icon: Server,
              },
            ].map(({ label, value, icon: Icon }) => (
              <Card key={label} className="p-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <CardDescription>{label}</CardDescription>
                    <CardTitle className="text-base truncate tabular-nums">{value}</CardTitle>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {data.insights.length > 0 && (
            <Card className="p-4">
              <CardTitle className="text-sm mb-2">Insights</CardTitle>
              <ul className="space-y-1.5">
                {data.insights.map((line) => (
                  <li key={line} className="text-sm text-fg flex gap-2">
                    <span className="mt-1.5 w-1 h-1 rounded-full bg-accent shrink-0" />
                    {line}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <div className="grid lg:grid-cols-2 gap-3">
            <Card className="p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Server className="w-4 h-4 text-accent" />
                <CardTitle className="text-sm">Server identity</CardTitle>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Kv label="Hostname" value={data.identity.hostname} copy />
                <Kv label="FQDN" value={data.identity.fqdn} copy />
                <Kv label="Kernel" value={data.identity.kernel} />
                <Kv label="Machine ID" value={data.identity.machineId} mono copy />
                <Kv label="Public IPv4" value={data.identity.publicIpv4} mono copy />
                <Kv label="Public IPv6" value={data.identity.publicIpv6} mono copy />
                <Kv
                  label="Host IPv4"
                  value={(data.identity.primaryIpv4 || []).join(", ")}
                  mono
                  copy
                />
                <Kv
                  label="Host IPv6"
                  value={(data.identity.primaryIpv6 || []).slice(0, 4).join(", ")}
                  mono
                  copy
                />
                <Kv
                  label="Default route"
                  value={
                    data.summary.defaultGateway
                      ? `${data.summary.defaultGateway}${
                          data.summary.defaultDevice
                            ? ` via ${data.summary.defaultDevice}`
                            : ""
                        }`
                      : undefined
                  }
                  mono
                />
              </div>
              <p className="text-[11px] text-muted">
                Scanned {new Date(data.scannedAt).toLocaleString()}
              </p>
            </Card>

            <Card className="p-4 space-y-3">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-accent" />
                <CardTitle className="text-sm">User / SSH session</CardTitle>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Kv
                  label="User"
                  value={
                    data.user.uid
                      ? `${data.user.username} (uid ${data.user.uid})`
                      : data.user.username
                  }
                />
                <Kv label="TTY" value={data.user.tty} mono />
                <Kv label="SSH client IP" value={data.user.sshClientIp} mono copy />
                <Kv label="SSH client port" value={data.user.sshClientPort} mono />
                <Kv label="SSH server port" value={data.user.sshServerPort} mono />
                <Kv
                  label="Groups"
                  value={data.user.groups.slice(0, 12).join(", ")}
                />
              </div>
              {data.user.sessions.length > 0 && (
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-muted mb-1.5">
                    Logged-in sessions
                  </div>
                  <div className="rounded-lg border border-border overflow-hidden">
                    <table className="min-w-full text-xs">
                      <thead className="bg-surface-2 text-muted">
                        <tr>
                          <th className="text-left font-medium px-2 py-1.5">User</th>
                          <th className="text-left font-medium px-2 py-1.5">Line</th>
                          <th className="text-left font-medium px-2 py-1.5">From</th>
                          <th className="text-left font-medium px-2 py-1.5">Since</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {data.user.sessions.slice(0, 12).map((s, i) => (
                          <tr key={`${s.user}-${s.line}-${i}`}>
                            <td className="px-2 py-1.5 text-fg">{s.user}</td>
                            <td className="px-2 py-1.5 font-mono text-muted">{s.line}</td>
                            <td className="px-2 py-1.5 font-mono text-muted">{s.host || "—"}</td>
                            <td className="px-2 py-1.5 text-muted">{s.since || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-3">
            <Card className="p-4 space-y-3 lg:col-span-1">
              <CardTitle className="text-sm">DNS</CardTitle>
              <div className="space-y-2">
                <div>
                  <div className="text-[11px] uppercase tracking-wide text-muted mb-1">
                    Nameservers
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {data.dns.nameservers.length === 0 ? (
                      <span className="text-sm text-muted">None</span>
                    ) : (
                      data.dns.nameservers.map((ns) => (
                        <Badge key={ns} tone="accent">
                          {ns}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
                {data.dns.search.length > 0 && (
                  <Kv label="Search" value={data.dns.search.join(" ")} mono />
                )}
                {data.dns.options.length > 0 && (
                  <Kv label="Options" value={data.dns.options.join(" ")} mono />
                )}
                <pre className="text-[11px] font-mono bg-surface-2 rounded-lg p-2 overflow-x-auto text-muted max-h-40">
                  {data.dns.resolvConf || "# empty /etc/resolv.conf"}
                </pre>
                {data.dns.systemdResolved && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setShowResolved((v) => !v)}
                  >
                    {showResolved ? "Hide" : "Show"} resolvectl status
                  </Button>
                )}
                {showResolved && data.dns.systemdResolved && (
                  <pre className="text-[11px] font-mono bg-surface-2 rounded-lg p-2 overflow-x-auto text-muted max-h-56">
                    {data.dns.systemdResolved}
                  </pre>
                )}
              </div>
            </Card>

            <Card className="p-4 space-y-3 lg:col-span-2 overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm">Routes</CardTitle>
                <Badge tone="neutral">{data.routes.length} entries</Badge>
              </div>
              {defaultRoutes.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {defaultRoutes.map((r, i) => (
                    <Badge key={`${r.family}-${i}`} tone="success">
                      default {r.family} → {r.gateway || "—"}
                      {r.device ? ` (${r.device})` : ""}
                    </Badge>
                  ))}
                </div>
              )}
              <div className="rounded-lg border border-border overflow-auto max-h-72">
                <table className="min-w-full text-xs">
                  <thead className="bg-surface-2 text-muted sticky top-0">
                    <tr>
                      <th className="text-left font-medium px-2 py-1.5">Destination</th>
                      <th className="text-left font-medium px-2 py-1.5">Gateway</th>
                      <th className="text-left font-medium px-2 py-1.5">Device</th>
                      <th className="text-left font-medium px-2 py-1.5">Family</th>
                      <th className="text-left font-medium px-2 py-1.5">Metric</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {[...defaultRoutes, ...otherRoutes].map((r, i) => (
                      <tr
                        key={`${r.destination}-${r.device}-${i}`}
                        className={r.isDefault ? "bg-success-soft/40" : undefined}
                      >
                        <td className="px-2 py-1.5 font-mono text-fg">{r.destination}</td>
                        <td className="px-2 py-1.5 font-mono text-muted">{r.gateway || "—"}</td>
                        <td className="px-2 py-1.5 text-muted">{r.device || "—"}</td>
                        <td className="px-2 py-1.5 text-muted">{r.family}</td>
                        <td className="px-2 py-1.5 text-muted">{r.metric ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="p-3 border-b border-border flex flex-col lg:flex-row gap-2 lg:items-center lg:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search interfaces, MAC, IP…"
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-border bg-surface-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent/30"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["all", "All"],
                    ["up", "Up"],
                    ["down", "Down"],
                    ["loopback", "Loopback"],
                  ] as const
                ).map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setIfaceFilter(v)}
                    className={cn(
                      "h-8 px-2.5 rounded-md border text-xs",
                      ifaceFilter === v
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border text-muted hover:text-fg"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {filteredIfaces.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted">No interfaces match.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-surface-2 text-xs text-muted uppercase tracking-wide">
                    <tr>
                      <th className="text-left font-medium px-3 py-2.5">Interface</th>
                      <th className="text-left font-medium px-3 py-2.5">State</th>
                      <th className="text-left font-medium px-3 py-2.5">Addresses</th>
                      <th className="text-left font-medium px-3 py-2.5">MAC</th>
                      <th className="text-left font-medium px-3 py-2.5">RX / TX</th>
                      <th className="text-left font-medium px-3 py-2.5">Errors</th>
                      <th className="text-right font-medium px-3 py-2.5">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredIfaces.map((iface) => (
                      <tr key={iface.name} className="hover:bg-surface-2/60">
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-fg">{iface.name}</div>
                          <div className="text-xs text-muted">
                            {[
                              iface.kind,
                              iface.mtu ? `mtu ${iface.mtu}` : null,
                              iface.master ? `master ${iface.master}` : null,
                              iface.speedMbps ? `${iface.speedMbps} Mb/s` : null,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "—"}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge tone={stateTone(iface)}>{iface.state}</Badge>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="space-y-0.5 max-w-xs">
                            {iface.addresses.length === 0 ? (
                              <span className="text-xs text-muted">No address</span>
                            ) : (
                              iface.addresses.slice(0, 4).map((a) => (
                                <div
                                  key={`${a.family}-${a.address}`}
                                  className="font-mono text-xs text-fg truncate"
                                  title={`${a.address}/${a.prefix}`}
                                >
                                  {a.address}/{a.prefix}
                                </div>
                              ))
                            )}
                            {iface.addresses.length > 4 && (
                              <span className="text-[11px] text-muted">
                                +{iface.addresses.length - 4} more
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-muted">
                          {iface.mac || "—"}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-muted tabular-nums">
                          <div>↓ {formatBytes(iface.rxBytes)}</div>
                          <div>↑ {formatBytes(iface.txBytes)}</div>
                        </td>
                        <td className="px-3 py-2.5 text-xs tabular-nums">
                          <span
                            className={
                              iface.rxErrors + iface.txErrors > 0
                                ? "text-danger"
                                : "text-muted"
                            }
                          >
                            {iface.rxErrors + iface.txErrors}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setSelected(iface)}
                          >
                            View
                          </Button>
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

      {selected && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface border border-border rounded-xl shadow-xl">
            <div className="sticky top-0 bg-surface border-b border-border px-4 py-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-fg">{selected.name}</h2>
                <p className="text-xs text-muted mt-0.5">
                  {selected.state}
                  {selected.kind ? ` · ${selected.kind}` : ""}
                </p>
              </div>
              <button
                type="button"
                className="p-1 rounded-md hover:bg-surface-2 text-muted"
                onClick={() => setSelected(null)}
              >
                ×
              </button>
            </div>
            <div className="p-4 space-y-4 text-sm">
              <div className="flex flex-wrap gap-1.5">
                <Badge tone={stateTone(selected)}>{selected.state}</Badge>
                {selected.isLoopback && <Badge tone="neutral">loopback</Badge>}
                {selected.flags.slice(0, 8).map((f) => (
                  <Badge key={f} tone="neutral">
                    {f}
                  </Badge>
                ))}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Kv label="Index" value={selected.index} />
                <Kv label="MTU" value={selected.mtu} />
                <Kv label="MAC" value={selected.mac} mono copy />
                <Kv label="Master" value={selected.master} />
                <Kv label="Speed" value={selected.speedMbps ? `${selected.speedMbps} Mb/s` : null} />
                <Kv
                  label="Carrier"
                  value={
                    selected.carrier === undefined
                      ? null
                      : selected.carrier
                        ? "yes"
                        : "no"
                  }
                />
              </div>
              <div>
                <div className="text-xs text-muted mb-1.5">Addresses</div>
                {selected.addresses.length === 0 ? (
                  <p className="text-muted text-xs">None</p>
                ) : (
                  <div className="space-y-1">
                    {selected.addresses.map((a) => (
                      <div
                        key={`${a.family}-${a.address}-${a.prefix}`}
                        className="font-mono text-xs bg-surface-2 rounded-lg px-2 py-1.5 flex justify-between gap-2"
                      >
                        <span>
                          {a.address}/{a.prefix}
                        </span>
                        <span className="text-muted">
                          {a.family}
                          {a.scope ? ` · ${a.scope}` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-surface-2 p-3 space-y-1">
                  <div className="text-xs text-muted">Receive</div>
                  <div>{formatBytes(selected.rxBytes)}</div>
                  <div className="text-xs text-muted">
                    {selected.rxPackets.toLocaleString()} pkts · {selected.rxErrors} err ·{" "}
                    {selected.rxDropped} drop
                  </div>
                </div>
                <div className="rounded-lg bg-surface-2 p-3 space-y-1">
                  <div className="text-xs text-muted">Transmit</div>
                  <div>{formatBytes(selected.txBytes)}</div>
                  <div className="text-xs text-muted">
                    {selected.txPackets.toLocaleString()} pkts · {selected.txErrors} err ·{" "}
                    {selected.txDropped} drop
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}
