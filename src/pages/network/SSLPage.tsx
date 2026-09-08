import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Copy,
  FileKey,
  Globe,
  Key,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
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

interface SslCertificateInfo {
  domain: string;
  port: number;
  protocol: string;
  issuer: string;
  issuerCommonName?: string;
  issuerOrganization?: string;
  subject: string;
  subjectCommonName?: string;
  subjectOrganization?: string;
  validFrom: string;
  validUntil: string;
  daysUntilExpiry: number;
  isExpired: boolean;
  fingerprint: string;
  serialNumber: string;
  signatureAlgorithm: string;
  keySize?: number;
  sanDomains?: string[];
  certificateType?: string;
  isAutoRenewal?: boolean;
  renewalMethod?: string;
  source?: "live" | "file" | "letsencrypt" | "nginx";
  certPath?: string;
  keyPath?: string;
  lineage?: string;
  nginxSites?: string[];
}

interface SslInfo {
  certificates: SslCertificateInfo[];
  scanTime: string;
  totalScanned: number;
  expiredCount: number;
  expiringSoonCount: number;
  validCount: number;
  letsEncryptCount: number;
  selfSignedCount: number;
  liveCount: number;
  fileCount: number;
  insights: string[];
  tools: {
    openssl: boolean;
    certbot: boolean;
    acmeSh: boolean;
  };
  autoRenewal: {
    enabled: boolean;
    method?: string;
  };
}

type StatusFilter = "all" | "valid" | "soon" | "expired";
type TypeFilter = "all" | "letsencrypt" | "self-signed" | "commercial" | "other";
type SourceFilter = "all" | "live" | "letsencrypt" | "nginx" | "file";
type IssueMethod = "nginx" | "standalone" | "webroot";

function expiryTone(cert: SslCertificateInfo): "danger" | "warning" | "success" {
  if (cert.isExpired) return "danger";
  if (cert.daysUntilExpiry <= 30) return "warning";
  return "success";
}

function typeLabel(type?: string) {
  switch (type) {
    case "letsencrypt":
      return "Let's Encrypt";
    case "cloudflare":
      return "Cloudflare";
    case "aws":
      return "AWS";
    case "google":
      return "Google";
    case "self-signed":
      return "Self-signed";
    case "commercial":
      return "Commercial";
    default:
      return "Unknown";
  }
}

function sourceLabel(source?: string) {
  switch (source) {
    case "live":
      return "Live TLS";
    case "letsencrypt":
      return "Let's Encrypt";
    case "nginx":
      return "Nginx";
    case "file":
      return "File";
    default:
      return "Unknown";
  }
}

function formatDate(value: string) {
  try {
    return new Date(value).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return value || "—";
  }
}

function IssueCertModal({
  open,
  busy,
  certbotAvailable,
  onClose,
  onSubmit,
}: {
  open: boolean;
  busy: boolean;
  certbotAvailable: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    domains: string[];
    email?: string;
    method: IssueMethod;
    webroot?: string;
  }) => void;
}) {
  const [domains, setDomains] = useState("");
  const [email, setEmail] = useState("");
  const [method, setMethod] = useState<IssueMethod>("nginx");
  const [webroot, setWebroot] = useState("/var/www/html");

  useEffect(() => {
    if (!open) return;
    setDomains("");
    setEmail("");
    setMethod("nginx");
    setWebroot("/var/www/html");
  }, [open]);

  if (!open) return null;

  const domainList = domains
    .split(/[\s,]+/)
    .map((d) => d.trim())
    .filter(Boolean);
  const valid = domainList.length > 0 && certbotAvailable;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-xl shadow-xl">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-fg">Issue Let's Encrypt cert</h2>
            <p className="text-xs text-muted mt-0.5">
              Uses certbot on the remote host. DNS must point here.
            </p>
          </div>
          <button type="button" className="p-1 rounded-md hover:bg-surface-2 text-muted" onClick={onClose}>
            ×
          </button>
        </div>
        <form
          className="p-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid || busy) return;
            onSubmit({
              domains: domainList,
              ...(email.trim() ? { email: email.trim() } : {}),
              method,
              ...(method === "webroot" ? { webroot } : {}),
            });
          }}
        >
          {!certbotAvailable && (
            <p className="text-xs text-danger bg-danger-soft rounded-lg px-3 py-2">
              Certbot is not installed on this server.
            </p>
          )}
          <div>
            <label className="text-xs font-medium text-muted">Domains</label>
            <input
              value={domains}
              onChange={(e) => setDomains(e.target.value)}
              placeholder="example.com www.example.com"
              className="mt-1 w-full h-10 px-3 rounded-lg border border-border bg-surface-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted">Email (optional)</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="mt-1 w-full h-10 px-3 rounded-lg border border-border bg-surface-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted">Challenge method</label>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {(
                [
                  ["nginx", "Nginx"],
                  ["standalone", "Standalone"],
                  ["webroot", "Webroot"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMethod(value)}
                  className={cn(
                    "h-10 rounded-lg border text-xs font-medium",
                    method === value
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border bg-surface-2 text-muted"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {method === "webroot" && (
            <div>
              <label className="text-xs font-medium text-muted">Webroot path</label>
              <input
                value={webroot}
                onChange={(e) => setWebroot(e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-border bg-surface-2 text-sm font-mono text-fg focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!valid || busy}>
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Issue certificate
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SelfSignedModal({
  open,
  busy,
  onClose,
  onSubmit,
}: {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onSubmit: (payload: { commonName: string; days: number; keySize: 2048 | 4096 }) => void;
}) {
  const [commonName, setCommonName] = useState("localhost");
  const [days, setDays] = useState("365");
  const [keySize, setKeySize] = useState<2048 | 4096>(2048);

  useEffect(() => {
    if (!open) return;
    setCommonName("localhost");
    setDays("365");
    setKeySize(2048);
  }, [open]);

  if (!open) return null;

  const daysNum = Number(days);
  const valid =
    /^[a-zA-Z0-9.*_-]+$/.test(commonName.trim()) &&
    Number.isInteger(daysNum) &&
    daysNum >= 1 &&
    daysNum <= 3650;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-surface border border-border rounded-xl shadow-xl">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-fg">Generate self-signed</h2>
            <p className="text-xs text-muted mt-0.5">
              Writes to /etc/ssl/local (server.crt + server.key)
            </p>
          </div>
          <button type="button" className="p-1 rounded-md hover:bg-surface-2 text-muted" onClick={onClose}>
            ×
          </button>
        </div>
        <form
          className="p-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid || busy) return;
            onSubmit({ commonName: commonName.trim(), days: daysNum, keySize });
          }}
        >
          <div>
            <label className="text-xs font-medium text-muted">Common name</label>
            <input
              value={commonName}
              onChange={(e) => setCommonName(e.target.value)}
              className="mt-1 w-full h-10 px-3 rounded-lg border border-border bg-surface-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium text-muted">Days valid</label>
              <input
                value={days}
                onChange={(e) => setDays(e.target.value.replace(/[^\d]/g, ""))}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-border bg-surface-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">Key size</label>
              <div className="mt-1 grid grid-cols-2 gap-1.5">
                {([2048, 4096] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setKeySize(n)}
                    className={cn(
                      "h-10 rounded-lg border text-xs font-medium",
                      keySize === n
                        ? "border-accent bg-accent text-accent-fg"
                        : "border-border bg-surface-2 text-muted"
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!valid || busy}>
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileKey className="w-3.5 h-3.5" />}
              Generate
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SSLPage() {
  const { runElevated, sudoModalProps } = useElevatedAction();
  const [sslInfo, setSslInfo] = useState<SslInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<SslCertificateInfo | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [type, setType] = useState<TypeFilter>("all");
  const [source, setSource] = useState<SourceFilter>("all");
  const [copied, setCopied] = useState("");
  const [issueOpen, setIssueOpen] = useState(false);
  const [selfSignedOpen, setSelfSignedOpen] = useState(false);

  const runSsl = useCallback(
    <T,>(event: string, params?: Record<string, unknown>) =>
      runElevated<T>(event, params, 120000),
    [runElevated]
  );

  const fetchSSL = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await runSsl<SslInfo>("network:action:ssl");
    setLoading(false);
    if (res.success && res.data) {
      setSslInfo(res.data);
      setNotice("");
    } else {
      setError(res.error || "Failed to scan SSL/TLS certificates");
    }
  }, [runSsl]);

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchSSL();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchSSL]);

  const filtered = useMemo(() => {
    const certs = sslInfo?.certificates || [];
    const q = search.trim().toLowerCase();
    return certs.filter((c) => {
      if (status === "valid" && (c.isExpired || c.daysUntilExpiry <= 30)) return false;
      if (status === "soon" && (c.isExpired || c.daysUntilExpiry > 30)) return false;
      if (status === "expired" && !c.isExpired) return false;
      if (type === "letsencrypt" && c.certificateType !== "letsencrypt") return false;
      if (type === "self-signed" && c.certificateType !== "self-signed") return false;
      if (type === "commercial" && c.certificateType !== "commercial") return false;
      if (
        type === "other" &&
        ["letsencrypt", "self-signed", "commercial"].includes(c.certificateType || "")
      ) {
        return false;
      }
      if (source !== "all" && c.source !== source) return false;
      if (!q) return true;
      const hay = [
        c.domain,
        c.subject,
        c.issuer,
        c.certPath,
        c.lineage,
        ...(c.sanDomains || []),
        ...(c.nginxSites || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [sslInfo, search, status, type, source]);

  const copyText = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      /* ignore */
    }
  };

  const renew = async (lineage?: string, dryRun = false) => {
    setBusy(true);
    setNotice("");
    setError("");
    const res = await runSsl<{ output?: string }>("network:action:ssl:renew", {
      ...(lineage ? { lineage } : {}),
      dryRun,
    });
    setBusy(false);
    if (res.success) {
      setNotice(
        dryRun
          ? "Dry-run renew succeeded."
          : lineage
            ? `Renewed lineage ${lineage}.`
            : "Certificate renew completed."
      );
      await fetchSSL();
    } else {
      setError(res.error || "Renew failed");
    }
  };

  const issue = async (payload: {
    domains: string[];
    email?: string;
    method: IssueMethod;
    webroot?: string;
  }) => {
    setBusy(true);
    setNotice("");
    setError("");
    const res = await runSsl<{ output?: string }>("network:action:ssl:issue", payload);
    setBusy(false);
    if (res.success) {
      setIssueOpen(false);
      setNotice(`Issued certificate for ${payload.domains.join(", ")}.`);
      await fetchSSL();
    } else {
      setError(res.error || "Issue failed");
    }
  };

  const selfSigned = async (payload: {
    commonName: string;
    days: number;
    keySize: 2048 | 4096;
  }) => {
    setBusy(true);
    setNotice("");
    setError("");
    const res = await runSsl<{ certPath?: string; keyPath?: string }>(
      "network:action:ssl:selfsigned",
      payload
    );
    setBusy(false);
    if (res.success) {
      setSelfSignedOpen(false);
      setNotice(
        `Self-signed cert written to ${res.data?.certPath || "/etc/ssl/local/server.crt"}`
      );
      await fetchSSL();
    } else {
      setError(res.error || "Self-signed generation failed");
    }
  };

  return (
    <PageShell>
      <PageHeader
        title="SSL / TLS"
        description="Monitor live certificates, Let's Encrypt lineages, and nginx SSL paths — renew or issue when needed."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelfSignedOpen(true)}
              disabled={busy}
            >
              <FileKey className="w-3.5 h-3.5" />
              Self-signed
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIssueOpen(true)}
              disabled={busy}
            >
              <Plus className="w-3.5 h-3.5" />
              Issue LE
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void renew(undefined, true)}
              disabled={busy || !sslInfo?.tools.certbot}
              title="Certbot renew --dry-run"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Dry-run renew
            </Button>
            <Button size="sm" onClick={() => void fetchSSL()} disabled={loading || busy}>
              <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
              Scan
            </Button>
          </div>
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

      {sslInfo && (
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
          {[
            { label: "Total", value: sslInfo.totalScanned, icon: Shield },
            { label: "Valid", value: sslInfo.validCount, icon: CheckCircle },
            { label: "Expiring ≤30d", value: sslInfo.expiringSoonCount, icon: Clock },
            { label: "Expired", value: sslInfo.expiredCount, icon: AlertTriangle },
            { label: "Let's Encrypt", value: sslInfo.letsEncryptCount, icon: Sparkles },
            { label: "Self-signed", value: sslInfo.selfSignedCount, icon: Key },
          ].map(({ label, value, icon: Icon }) => (
            <Card key={label} className="p-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <CardDescription>{label}</CardDescription>
                  <CardTitle className="text-xl tabular-nums">{value}</CardTitle>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {sslInfo && (
        <div className="grid lg:grid-cols-3 gap-3">
          <Card className="p-4 lg:col-span-2 space-y-2">
            <CardTitle className="text-sm">Insights</CardTitle>
            {sslInfo.insights.length === 0 ? (
              <p className="text-sm text-muted">No issues detected on this scan.</p>
            ) : (
              <ul className="space-y-1.5">
                {sslInfo.insights.map((line) => (
                  <li key={line} className="text-sm text-fg flex gap-2">
                    <span className="text-accent mt-1.5 w-1 h-1 rounded-full bg-accent shrink-0" />
                    {line}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-4 space-y-3">
            <CardTitle className="text-sm">Environment</CardTitle>
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={sslInfo.tools.openssl ? "success" : "neutral"}>
                openssl {sslInfo.tools.openssl ? "ok" : "missing"}
              </Badge>
              <Badge tone={sslInfo.tools.certbot ? "success" : "warning"}>
                certbot {sslInfo.tools.certbot ? "ok" : "missing"}
              </Badge>
              <Badge tone={sslInfo.tools.acmeSh ? "success" : "neutral"}>
                acme.sh {sslInfo.tools.acmeSh ? "ok" : "n/a"}
              </Badge>
              <Badge tone={sslInfo.autoRenewal.enabled ? "success" : "warning"}>
                auto-renew {sslInfo.autoRenewal.enabled ? sslInfo.autoRenewal.method || "on" : "off"}
              </Badge>
            </div>
            <p className="text-xs text-muted">
              Last scan {formatDate(sslInfo.scanTime)} · {sslInfo.liveCount} live ·{" "}
              {sslInfo.fileCount} on disk
            </p>
            {sslInfo.tools.certbot && (
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => void renew()}
              >
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                Renew all (certbot)
              </Button>
            )}
          </Card>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="p-3 border-b border-border flex flex-col lg:flex-row gap-2 lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search domain, issuer, path…"
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-border bg-surface-2 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent/30"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", "All"],
                ["valid", "Valid"],
                ["soon", "Soon"],
                ["expired", "Expired"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => setStatus(v)}
                className={cn(
                  "h-8 px-2.5 rounded-md border text-xs",
                  status === v
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted hover:text-fg"
                )}
              >
                {label}
              </button>
            ))}
            <select
              value={type}
              onChange={(e) => setType(e.target.value as TypeFilter)}
              className="h-8 px-2 rounded-md border border-border bg-surface-2 text-xs text-fg"
            >
              <option value="all">All types</option>
              <option value="letsencrypt">Let's Encrypt</option>
              <option value="self-signed">Self-signed</option>
              <option value="commercial">Commercial</option>
              <option value="other">Other</option>
            </select>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as SourceFilter)}
              className="h-8 px-2 rounded-md border border-border bg-surface-2 text-xs text-fg"
            >
              <option value="all">All sources</option>
              <option value="live">Live TLS</option>
              <option value="letsencrypt">Let's Encrypt</option>
              <option value="nginx">Nginx</option>
              <option value="file">File</option>
            </select>
          </div>
        </div>

        {loading && !sslInfo ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted text-sm">
            <Loader2 className="w-4 h-4 animate-spin" />
            Scanning certificates…
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Shield className="w-10 h-10 text-muted mx-auto mb-3" />
            <p className="text-sm font-medium text-fg">No certificates match</p>
            <p className="text-xs text-muted mt-1">
              Try clearing filters, or issue a Let's Encrypt / self-signed cert.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-surface-2 text-xs text-muted uppercase tracking-wide">
                <tr>
                  <th className="text-left font-medium px-3 py-2.5">Domain</th>
                  <th className="text-left font-medium px-3 py-2.5">Status</th>
                  <th className="text-left font-medium px-3 py-2.5">Type</th>
                  <th className="text-left font-medium px-3 py-2.5">Source</th>
                  <th className="text-left font-medium px-3 py-2.5">Expires</th>
                  <th className="text-left font-medium px-3 py-2.5">Renewal</th>
                  <th className="text-right font-medium px-3 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((cert, idx) => (
                  <tr key={`${cert.fingerprint}-${cert.domain}-${idx}`} className="hover:bg-surface-2/60">
                    <td className="px-3 py-2.5">
                      <div className="flex items-start gap-2 min-w-[12rem]">
                        <Globe className="w-3.5 h-3.5 text-muted mt-0.5 shrink-0" />
                        <div>
                          <div className="font-medium text-fg">{cert.domain}</div>
                          <div className="text-xs text-muted">
                            {cert.port > 0 ? `${cert.protocol} :${cert.port}` : cert.protocol}
                            {cert.lineage ? ` · ${cert.lineage}` : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge tone={expiryTone(cert)}>
                        {cert.isExpired
                          ? "Expired"
                          : cert.daysUntilExpiry <= 30
                            ? "Expiring soon"
                            : "Valid"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-muted">{typeLabel(cert.certificateType)}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone="neutral">{sourceLabel(cert.source)}</Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium tabular-nums text-fg">
                        {cert.isExpired
                          ? `${Math.abs(cert.daysUntilExpiry)}d ago`
                          : `${cert.daysUntilExpiry}d`}
                      </div>
                      <div className="text-xs text-muted">{formatDate(cert.validUntil)}</div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted">
                      {cert.isAutoRenewal
                        ? cert.renewalMethod || "auto"
                        : cert.renewalMethod || "manual"}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        {(cert.lineage || cert.certificateType === "letsencrypt") &&
                          sslInfo?.tools.certbot && (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={busy}
                              onClick={() =>
                                void renew(cert.lineage || cert.domain, false)
                              }
                              title="Renew this lineage"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setSelected(cert)}
                        >
                          Details
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selected && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-surface border border-border rounded-xl shadow-xl">
            <div className="sticky top-0 bg-surface border-b border-border px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-accent" />
                <h2 className="text-sm font-semibold text-fg">Certificate details</h2>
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
                <Badge tone={expiryTone(selected)}>{typeLabel(selected.certificateType)}</Badge>
                <Badge tone="neutral">{sourceLabel(selected.source)}</Badge>
                {selected.port > 0 && (
                  <Badge tone="neutral">
                    {selected.protocol}:{selected.port}
                  </Badge>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <div className="rounded-lg bg-surface-2 p-3 space-y-1">
                  <div className="text-xs text-muted">Domain / CN</div>
                  <div className="font-medium text-fg break-all">
                    {selected.domain}
                    {selected.subjectCommonName && selected.subjectCommonName !== selected.domain
                      ? ` (${selected.subjectCommonName})`
                      : ""}
                  </div>
                </div>
                <div className="rounded-lg bg-surface-2 p-3 space-y-1">
                  <div className="text-xs text-muted">Validity</div>
                  <div className="text-fg">
                    {formatDate(selected.validFrom)} → {formatDate(selected.validUntil)}
                  </div>
                </div>
              </div>

              {[
                ["Subject", selected.subject],
                ["Issuer", selected.issuer],
                ["Fingerprint (SHA-256)", selected.fingerprint],
                ["Serial", selected.serialNumber],
                ["Signature", selected.signatureAlgorithm],
                ["Key size", selected.keySize ? `${selected.keySize} bits` : ""],
                ["Cert path", selected.certPath || ""],
                ["Key path", selected.keyPath || ""],
                ["Lineage", selected.lineage || ""],
              ]
                .filter(([, v]) => v)
                .map(([label, value]) => (
                  <div key={label as string}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted">{label}</span>
                      <button
                        type="button"
                        className="text-xs text-accent inline-flex items-center gap-1"
                        onClick={() => void copyText(label as string, value as string)}
                      >
                        <Copy className="w-3 h-3" />
                        {copied === label ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <p className="font-mono text-xs bg-surface-2 rounded-lg p-2 break-all text-fg">
                      {value}
                    </p>
                  </div>
                ))}

              {selected.sanDomains && selected.sanDomains.length > 0 && (
                <div>
                  <div className="text-xs text-muted mb-1.5">SANs</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.sanDomains.map((d) => (
                      <Badge key={d} tone="neutral">
                        {d}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {selected.nginxSites && selected.nginxSites.length > 0 && (
                <div>
                  <div className="text-xs text-muted mb-1.5">Nginx sites</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.nginxSites.map((d) => (
                      <Badge key={d} tone="accent">
                        {d}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <IssueCertModal
        open={issueOpen}
        busy={busy}
        certbotAvailable={!!sslInfo?.tools.certbot}
        onClose={() => setIssueOpen(false)}
        onSubmit={(p) => void issue(p)}
      />
      <SelfSignedModal
        open={selfSignedOpen}
        busy={busy}
        onClose={() => setSelfSignedOpen(false)}
        onSubmit={(p) => void selfSigned(p)}
      />
      <SudoModal {...sudoModalProps} />
    </PageShell>
  );
}
