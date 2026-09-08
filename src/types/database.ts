export type DatabaseServiceStatus =
  | "running"
  | "stopped"
  | "available"
  | "unknown";

export interface DatabaseEngineInfo {
  id: string;
  name: string;
  installed: boolean;
  status: DatabaseServiceStatus;
  version?: string;
  enabled?: string;
  port?: number;
  serviceUnit?: string;
  docker?: boolean;
  controllable?: boolean;
  error?: string;
}

export interface DatabaseOverview {
  engines: DatabaseEngineInfo[];
  installedCount: number;
  error?: string;
}
