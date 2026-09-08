import { useEffect, useState } from "react";
import { Copy, Hash, Loader2, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { formatBytes } from "../../../lib/format";

export interface FileStat {
  path: string;
  type: string;
  size: number;
  modeOctal: string;
  modeHuman: string;
  owner: string;
  group: string;
  uid: string;
  gid: string;
  atime: number;
  mtime: number;
  ctime: number;
  inode: string;
  links: string;
  device: string;
  realPath: string;
  fileType: string;
}

interface PropertiesModalProps {
  open: boolean;
  loading: boolean;
  error?: string;
  stat: FileStat | null;
  checksum?: { algo: string; hash: string } | null;
  checksumLoading?: boolean;
  onChecksum: (algo: "md5" | "sha256") => void;
  onClose: () => void;
}

function fmtDate(ms: number) {
  if (!ms) return "—";
  return new Date(ms).toLocaleString();
}

export function PropertiesModal({
  open,
  loading,
  error,
  stat,
  checksum,
  checksumLoading,
  onChecksum,
  onClose,
}: PropertiesModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) setCopied(false);
  }, [open]);

  if (!open) return null;

  const isDir = Boolean(
    stat &&
      (/directory/i.test(stat.type) || /directory/i.test(stat.fileType))
  );

  const rows = stat
    ? [
        ["Path", stat.path],
        ["Real path", stat.realPath],
        ["Type", stat.fileType || stat.type],
        [isDir ? "Disk usage" : "Size", formatBytes(stat.size)],
        ["Permissions", `${stat.modeHuman} (${stat.modeOctal})`],
        ["Owner", `${stat.owner}:${stat.group} (${stat.uid}:${stat.gid})`],
        ["Inode", stat.inode],
        ["Links", stat.links],
        ["Accessed", fmtDate(stat.atime)],
        ["Modified", fmtDate(stat.mtime)],
        ["Changed", fmtDate(stat.ctime)],
      ]
    : [];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg bg-surface border border-border rounded-xl shadow-xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h2 className="text-sm font-semibold text-fg">Properties</h2>
          <button
            type="button"
            className="p-1 rounded-md hover:bg-surface-2 text-muted"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3">
          {loading && (
            <div className="py-10 text-center text-muted text-sm">
              <Loader2 className="w-5 h-5 animate-spin mx-auto text-accent" />
              <p className="mt-2">Loading…</p>
            </div>
          )}
          {error && (
            <div className="text-sm text-danger bg-danger-soft rounded-lg px-3 py-2">
              {error}
            </div>
          )}
          {!loading &&
            rows.map(([label, value]) => (
              <div
                key={String(label)}
                className="flex gap-3 text-sm border-b border-border pb-2 last:border-0"
              >
                <div className="w-28 shrink-0 text-muted">{label}</div>
                <div className="font-mono text-fg break-all">{value}</div>
              </div>
            ))}

          {!loading && stat && (
            <div className="pt-2 space-y-2">
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-accent" />
                <span className="text-sm font-medium text-fg">Checksum</span>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={checksumLoading}
                  onClick={() => onChecksum("sha256")}
                >
                  SHA-256
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={checksumLoading}
                  onClick={() => onChecksum("md5")}
                >
                  MD5
                </Button>
              </div>
              {checksumLoading && (
                <p className="text-xs text-muted inline-flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Computing…
                </p>
              )}
              {checksum && (
                <div className="rounded-lg bg-surface-2 border border-border p-2">
                  <div className="text-[11px] text-muted mb-1">
                    {checksum.algo.toUpperCase()}
                  </div>
                  <div className="flex items-start gap-2">
                    <code className="text-xs font-mono text-fg break-all flex-1">
                      {checksum.hash}
                    </code>
                    <button
                      type="button"
                      className="p-1 rounded hover:bg-surface text-muted"
                      title="Copy"
                      onClick={async () => {
                        await navigator.clipboard.writeText(checksum.hash);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1200);
                      }}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {copied && (
                    <div className="text-[11px] text-success mt-1">Copied</div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
