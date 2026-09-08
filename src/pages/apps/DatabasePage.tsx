import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Boxes,
  Container,
  Cylinder,
  Database,
  HardDrive,
  Hexagon,
  Layers,
  Loader2,
  MemoryStick,
  Network,
  Play,
  RefreshCw,
  Server,
  Square,
  Table2,
  Workflow,
  Zap,
} from "lucide-react";
import { useSocket } from "@/hooks/useSocket";
import {
  Badge,
  Button,
  Card,
  PageHeader,
  PageShell,
} from "@/components/ui";
import type {
  DatabaseEngineInfo,
  DatabaseOverview,
  DatabaseServiceStatus,
} from "@/types/database";

const ICON_MAP: Record<string, { icon: React.ReactNode; iconBg: string }> = {
  postgresql: {
    icon: <Database className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  mysql: {
    icon: <Boxes className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  mariadb: {
    icon: <Boxes className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  redis: {
    icon: <MemoryStick className="w-5 h-5 text-danger" />,
    iconBg: "bg-danger-soft",
  },
  mongodb: {
    icon: <Cylinder className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  sqlite: {
    icon: <Table2 className="w-5 h-5 text-muted" />,
    iconBg: "bg-surface-2",
  },
  memcached: {
    icon: <Zap className="w-5 h-5 text-warning" />,
    iconBg: "bg-warning-soft",
  },
  elasticsearch: {
    icon: <Network className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  opensearch: {
    icon: <Network className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  couchdb: {
    icon: <Layers className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  cassandra: {
    icon: <Hexagon className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  neo4j: {
    icon: <Workflow className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  influxdb: {
    icon: <HardDrive className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  clickhouse: {
    icon: <Server className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  mssql: {
    icon: <Database className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  oracle: {
    icon: <Cylinder className="w-5 h-5 text-danger" />,
    iconBg: "bg-danger-soft",
  },
  cockroachdb: {
    icon: <Hexagon className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  valkey: {
    icon: <MemoryStick className="w-5 h-5 text-danger" />,
    iconBg: "bg-danger-soft",
  },
  keydb: {
    icon: <MemoryStick className="w-5 h-5 text-danger" />,
    iconBg: "bg-danger-soft",
  },
  dragonfly: {
    icon: <Zap className="w-5 h-5 text-danger" />,
    iconBg: "bg-danger-soft",
  },
  etcd: {
    icon: <Layers className="w-5 h-5 text-muted" />,
    iconBg: "bg-surface-2",
  },
  scylladb: {
    icon: <Hexagon className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  arangodb: {
    icon: <Workflow className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  rethinkdb: {
    icon: <Network className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  firebird: {
    icon: <Database className="w-5 h-5 text-warning" />,
    iconBg: "bg-warning-soft",
  },
  duckdb: {
    icon: <Table2 className="w-5 h-5 text-muted" />,
    iconBg: "bg-surface-2",
  },
  surrealdb: {
    icon: <Layers className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
  tidb: {
    icon: <Server className="w-5 h-5 text-accent" />,
    iconBg: "bg-accent-soft",
  },
};

const DEFAULT_ICON = {
  icon: <Database className="w-5 h-5 text-muted" />,
  iconBg: "bg-surface-2",
};

function statusTone(
  status?: DatabaseServiceStatus,
): "success" | "danger" | "warning" | "neutral" {
  if (status === "running" || status === "available") return "success";
  if (status === "stopped") return "danger";
  return "neutral";
}

function statusLabel(status?: DatabaseServiceStatus): string {
  if (status === "running") return "Running";
  if (status === "stopped") return "Stopped";
  if (status === "available") return "Available";
  return "Unknown";
}

function EngineCard({
  info,
  actionLoading,
  onStart,
  onStop,
}: {
  info: DatabaseEngineInfo;
  actionLoading: string | null;
  onStart: () => void;
  onStop: () => void;
}) {
  const visual = ICON_MAP[info.id] || DEFAULT_ICON;
  const busy = actionLoading === info.id;
  const showControls = info.installed && info.controllable && !info.docker;

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div
          className={`w-10 h-10 ${visual.iconBg} rounded-lg flex items-center justify-center`}
        >
          {visual.icon}
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge tone={info.installed ? "success" : "neutral"} dot>
            {info.installed ? "Installed" : "Not installed"}
          </Badge>
          {info.installed && (
            <Badge tone={statusTone(info.status)} dot>
              {statusLabel(info.status)}
            </Badge>
          )}
          {info.docker && (
            <Badge tone="warning">
              <Container className="w-3 h-3 mr-1" />
              Docker
            </Badge>
          )}
        </div>
      </div>

      <div className="flex-1">
        <h2 className="text-base font-semibold text-fg">{info.name}</h2>
        {info.installed && info.version && (
          <p className="mt-0.5 text-xs text-muted font-mono truncate">
            {info.version}
          </p>
        )}
        {info.installed && info.port !== undefined && (
          <p className="mt-1 text-xs text-muted">
            Port <span className="font-mono text-fg">{info.port}</span>
            {info.serviceUnit && (
              <span className="ml-2 font-mono text-[11px] opacity-70">
                {info.serviceUnit}
              </span>
            )}
          </p>
        )}
      </div>

      {showControls && (
        <div className="flex items-center gap-2 pt-1 border-t border-border">
          <Button
            variant="secondary"
            size="sm"
            className="flex-1"
            disabled={busy || info.status === "running"}
            onClick={onStart}
          >
            {busy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            Start
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="flex-1"
            disabled={busy || info.status === "stopped"}
            onClick={onStop}
          >
            {busy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Square className="w-3.5 h-3.5" />
            )}
            Stop
          </Button>
        </div>
      )}

      {info.installed && info.docker && (
        <p className="text-[11px] text-muted pt-1 border-t border-border">
          Managed by Docker — start/stop from Docker.
        </p>
      )}
    </Card>
  );
}

const DatabasePage = () => {
  const { socket, action } = useSocket();
  const [overview, setOverview] = useState<DatabaseOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchDatabases = useCallback(
    (showLoading = true) => {
      if (!socket?.current) return;
      if (showLoading) setLoading(true);
      setError("");

      const event = "ssh:action:database";
      const onResult = (data: DatabaseOverview) => {
        clearTimeout(timer);
        setLoading(false);
        if (data.error && (!data.engines || data.engines.length === 0)) {
          setError(data.error);
          return;
        }
        setOverview(data);
        if (data.error) setError(data.error);
      };

      const timer = setTimeout(() => {
        socket.current?.off(event, onResult);
        setLoading(false);
        setError("Scan timed out — check API/SSH connection and try again");
      }, 20000);

      socket.current.once(event, onResult);
      action(event);
    },
    [socket, action],
  );

  const controlService = useCallback(
    (op: "start" | "stop", id: string) => {
      if (!socket?.current) return;
      setActionLoading(id);
      setActionError("");

      socket.current.once(
        `ssh:action:database:${op}`,
        (res: { success: boolean; error?: string }) => {
          setActionLoading(null);
          if (!res.success) {
            setActionError(res.error || `Failed to ${op} service`);
          }
          // Refresh status after control action
          setTimeout(() => fetchDatabases(false), 800);
        },
      );

      action(`ssh:action:database:${op}`, { id });
    },
    [socket, action, fetchDatabases],
  );

  useEffect(() => {
    fetchDatabases(true);
  }, [fetchDatabases]);

  const engines = overview?.engines ?? [];
  const installedCount = overview?.installedCount ?? 0;
  const totalCount = engines.length;

  const visibleEngines = useMemo(() => {
    if (showAll) return engines;
    // Strict: installed only — never fall back to showing everything
    return engines.filter((e) => e.installed === true);
  }, [engines, showAll]);

  if (loading && !overview) {
    return (
      <PageShell>
        <div className="py-16 text-center text-muted">
          <Loader2 className="w-7 h-7 animate-spin mx-auto text-accent" />
          <p className="mt-3 text-sm">Scanning for databases…</p>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        title="Databases"
        description="Installed engines and service status"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchDatabases(true)}
            disabled={loading}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        }
      />

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Databases installed</p>
          <p className="text-2xl font-semibold text-fg mt-0.5">
            {installedCount}
            <span className="text-base font-normal text-muted">
              {" "}
              / {totalCount}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={installedCount > 0 ? "success" : "neutral"} dot>
            {installedCount > 0 ? "Detected" : "None found"}
          </Badge>
          <Button
            variant={showAll ? "ghost" : "secondary"}
            size="sm"
            onClick={() => setShowAll(false)}
          >
            Installed only
          </Button>
          <Button
            variant={showAll ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setShowAll(true)}
          >
            Show all
          </Button>
        </div>
      </Card>

      {(error || actionError) && (
        <Card className="border-warning/40">
          <p className="text-sm text-warning">{actionError || error}</p>
        </Card>
      )}

      {!showAll && visibleEngines.length === 0 && (
        <Card>
          <p className="text-sm text-muted text-center py-6">
            No installed databases detected.{" "}
            <button
              type="button"
              className="text-accent underline"
              onClick={() => setShowAll(true)}
            >
              Show all engines
            </button>
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {visibleEngines.map((engine) => (
          <EngineCard
            key={engine.id}
            info={engine}
            actionLoading={actionLoading}
            onStart={() => controlService("start", engine.id)}
            onStop={() => controlService("stop", engine.id)}
          />
        ))}
      </div>
    </PageShell>
  );
};

export default DatabasePage;
