import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Container,
  Eye,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Search,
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

interface DockerContainer {
  id: string;
  name: string;
  image: string;
  status: string;
  state: string;
  ports: string;
  created: string;
}

interface DockerImage {
  id: string;
  repository: string;
  tag: string;
  size: string;
  created: string;
}

interface DockerData {
  scannedAt: string;
  installed: boolean;
  version?: string;
  daemonRunning: boolean;
  summary: {
    running: number;
    paused: number;
    stopped: number;
    images: number;
  };
  containers: DockerContainer[];
  images: DockerImage[];
  diskUsage: string;
  insights: string[];
}

type StateFilter = "all" | "running" | "exited" | "paused" | "other";

function stateTone(state: string): "success" | "warning" | "danger" | "neutral" {
  if (state === "running") return "success";
  if (state === "paused") return "warning";
  if (state === "exited") return "danger";
  return "neutral";
}

export default function DockerPage() {
  const { socket, action } = useSocket();
  const [data, setData] = useState<DockerData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [state, setState] = useState<StateFilter>("all");
  const [tab, setTab] = useState<"containers" | "images">("containers");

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
      "ssh:action:docker",
      (res: { success?: boolean; data?: DockerData; error?: string }) => {
        clearTimeout(timer);
        setLoading(false);
        if (res.success && res.data) setData(res.data);
        else setError(res.error || "Failed to load Docker info");
      }
    );
    action("ssh:action:docker");
  }, [socket, action]);

  useEffect(() => {
    const t = setTimeout(fetchAll, 0);
    return () => clearTimeout(t);
  }, [fetchAll]);

  const containers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.containers || []).filter((c) => {
      if (state === "running" && c.state !== "running") return false;
      if (state === "exited" && c.state !== "exited") return false;
      if (state === "paused" && c.state !== "paused") return false;
      if (
        state === "other" &&
        ["running", "exited", "paused"].includes(c.state)
      ) {
        return false;
      }
      if (!q) return true;
      return `${c.name} ${c.image} ${c.id} ${c.ports} ${c.status}`
        .toLowerCase()
        .includes(q);
    });
  }, [data, search, state]);

  const images = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.images || []).filter((img) => {
      if (!q) return true;
      return `${img.repository} ${img.tag} ${img.id}`.toLowerCase().includes(q);
    });
  }, [data, search]);

  return (
    <PageShell>
      <PageHeader
        title="Docker"
        description="Read-only view of containers and images. No start/stop/restart controls."
        actions={
          <Button size="sm" onClick={fetchAll} disabled={loading}>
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
          Loading Docker…
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <Card className="p-3">
              <CardDescription>Docker</CardDescription>
              <div className="mt-1 flex items-center gap-2">
                <Badge tone={data.installed ? "success" : "neutral"}>
                  {data.installed ? "installed" : "missing"}
                </Badge>
              </div>
              <p className="text-xs text-muted mt-1 truncate">{data.version || "—"}</p>
            </Card>
            <Card className="p-3">
              <CardDescription>Daemon</CardDescription>
              <CardTitle className="text-lg mt-1">
                <Badge tone={data.daemonRunning ? "success" : "danger"}>
                  {data.daemonRunning ? "running" : "down"}
                </Badge>
              </CardTitle>
            </Card>
            <Card className="p-3">
              <CardDescription>Running</CardDescription>
              <CardTitle className="text-xl tabular-nums mt-1">{data.summary.running}</CardTitle>
            </Card>
            <Card className="p-3">
              <CardDescription>Stopped</CardDescription>
              <CardTitle className="text-xl tabular-nums mt-1">{data.summary.stopped}</CardTitle>
            </Card>
            <Card className="p-3">
              <CardDescription>Images</CardDescription>
              <CardTitle className="text-xl tabular-nums mt-1">{data.summary.images}</CardTitle>
            </Card>
          </div>

          {data.insights.length > 0 && (
            <Card className="p-4">
              <CardTitle className="text-sm mb-2 flex items-center gap-2">
                <Eye className="w-4 h-4 text-accent" /> Viewer notes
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

          <Card className="overflow-hidden">
            <div className="p-3 border-b border-border flex flex-col lg:flex-row gap-2 lg:items-center lg:justify-between">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setTab("containers")}
                  className={cn(
                    "h-8 px-3 rounded-md border text-xs inline-flex items-center gap-1.5",
                    tab === "containers"
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border text-muted"
                  )}
                >
                  <Container className="w-3.5 h-3.5" />
                  Containers
                </button>
                <button
                  type="button"
                  onClick={() => setTab("images")}
                  className={cn(
                    "h-8 px-3 rounded-md border text-xs inline-flex items-center gap-1.5",
                    tab === "images"
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border text-muted"
                  )}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Images
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 items-center">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search…"
                    className="h-8 w-48 pl-8 pr-2 rounded-md border border-border bg-surface-2 text-xs focus:outline-none focus:ring-2 focus:ring-accent/30"
                  />
                </div>
                {tab === "containers" &&
                  (["all", "running", "exited", "paused", "other"] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setState(v)}
                      className={cn(
                        "h-8 px-2 rounded-md border text-xs capitalize",
                        state === v
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border text-muted"
                      )}
                    >
                      {v}
                    </button>
                  ))}
              </div>
            </div>

            {tab === "containers" ? (
              containers.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted">No containers</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-surface-2 text-xs text-muted uppercase">
                      <tr>
                        <th className="text-left font-medium px-3 py-2">Name</th>
                        <th className="text-left font-medium px-3 py-2">Image</th>
                        <th className="text-left font-medium px-3 py-2">State</th>
                        <th className="text-left font-medium px-3 py-2">Status</th>
                        <th className="text-left font-medium px-3 py-2">Ports</th>
                        <th className="text-left font-medium px-3 py-2">ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {containers.map((c) => (
                        <tr key={c.id}>
                          <td className="px-3 py-2 font-medium">{c.name || "—"}</td>
                          <td className="px-3 py-2 font-mono text-xs truncate max-w-[12rem]">
                            {c.image}
                          </td>
                          <td className="px-3 py-2">
                            <Badge tone={stateTone(c.state)}>{c.state}</Badge>
                          </td>
                          <td className="px-3 py-2 text-xs text-muted">{c.status}</td>
                          <td className="px-3 py-2 font-mono text-xs truncate max-w-[10rem]">
                            {c.ports || "—"}
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-muted">{c.id}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : images.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted">No images</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-surface-2 text-xs text-muted uppercase">
                    <tr>
                      <th className="text-left font-medium px-3 py-2">Repository</th>
                      <th className="text-left font-medium px-3 py-2">Tag</th>
                      <th className="text-left font-medium px-3 py-2">Size</th>
                      <th className="text-left font-medium px-3 py-2">Created</th>
                      <th className="text-left font-medium px-3 py-2">ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {images.map((img) => (
                      <tr key={`${img.id}-${img.repository}-${img.tag}`}>
                        <td className="px-3 py-2 font-medium">{img.repository}</td>
                        <td className="px-3 py-2">
                          <Badge tone="neutral">{img.tag}</Badge>
                        </td>
                        <td className="px-3 py-2 text-muted">{img.size}</td>
                        <td className="px-3 py-2 text-xs text-muted">{img.created}</td>
                        <td className="px-3 py-2 font-mono text-xs text-muted">{img.id}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {data.diskUsage && (
            <Card className="p-4">
              <CardTitle className="text-sm mb-2">docker system df</CardTitle>
              <pre className="text-[11px] font-mono bg-surface-2 rounded-lg p-3 overflow-x-auto text-muted">
                {data.diskUsage}
              </pre>
            </Card>
          )}
        </>
      )}
    </PageShell>
  );
}
